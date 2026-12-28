# RLS y Realtime en Supabase — Lecciones aprendidas

## Contexto

Al aplicar `fix_rls_security.sql` se reemplazó la policy `"votes: public read"` por `"votes: read own"` para proteger la privacidad de los votos individuales (necesario para blind polls). Esto introdujo tres bugs en cadena.

---

## Bug 1 — `vote_counts` heredaba la RLS restrictiva

### Problema

La vista `vote_counts` fue creada con `security_invoker = true`:

```sql
create or replace view vote_counts
  with (security_invoker = true)
as
  select poll_id, option_id, count(*) as votes
  from votes
  group by poll_id, option_id;
```

Con `security_invoker = true` la vista ejecuta la query con los permisos del usuario que la consulta. Como ese usuario solo puede leer sus propias filas en `votes`, la vista solo contaba su propio voto — devolviendo 1 o 0 en lugar del total real.

### Fix

Cambiar a `security_invoker = false` (security definer) para que la vista agregue todas las filas sin importar quién la consulta, sin exponer `user_id`:

```sql
create or replace view vote_counts
  with (security_invoker = false)
as
  select poll_id, option_id, count(*) as votes
  from (
    select poll_id, option_id from votes
    union all
    select poll_id, option_id from api_votes
  ) combined
  group by poll_id, option_id;
```

---

## Bug 2 — El cliente leía `votes` directamente en lugar de `vote_counts`

### Problema

`useVoteCounts` hacía la carga inicial y el `refresh` leyendo de `votes`:

```js
supabase.from('votes').select('option_id').eq('poll_id', pollId)
```

Con la nueva RLS, esta query solo devolvía el voto del usuario actual. Cualquier otro navegador que abriera el poll veía 0 votos aunque la DB tuviera datos.

### Fix

Leer de `vote_counts` en la carga inicial y en `refresh`:

```js
supabase.from('vote_counts').select('option_id, votes').eq('poll_id', pollId)
```

---

## Bug 3 — Realtime en `votes` también está sujeto a RLS

### Problema

Este es el más importante y menos obvio.

**Supabase Realtime respeta RLS en las subscripciones `postgres_changes`**. Si un usuario no tiene permiso de SELECT sobre una fila, no recibe el evento de cambio de esa fila.

Con la policy `"votes: read own"`, el canal:

```js
supabase.channel('votes:pollId')
  .on('postgres_changes', { table: 'votes', filter: `poll_id=eq.${pollId}` }, handler)
```

...solo recibía eventos de los votos del propio usuario. Los votos de otros usuarios llegaban a la DB pero nunca disparaban el handler en otros clientes — el Realtime era silencioso para ellos.

### Fix

Crear una tabla auxiliar `poll_tallies` con RLS pública y un trigger `SECURITY DEFINER` que la mantiene sincronizada con `votes`:

```sql
CREATE TABLE poll_tallies (
  poll_id uuid NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
  option_id uuid NOT NULL REFERENCES options(id) ON DELETE CASCADE,
  votes int NOT NULL DEFAULT 0,
  PRIMARY KEY (poll_id, option_id)
);

CREATE POLICY "poll_tallies: public read" ON poll_tallies FOR SELECT USING (true);

ALTER PUBLICATION supabase_realtime ADD TABLE poll_tallies;
ALTER TABLE poll_tallies REPLICA IDENTITY FULL;
```

El trigger actualiza `poll_tallies` en cada INSERT/UPDATE/DELETE en `votes`. Como `poll_tallies` tiene RLS pública, todos los clientes reciben los eventos Realtime.

El cliente escucha `poll_tallies` como señal de cambio y hace un re-fetch de `vote_counts` para obtener los totales reales:

```js
supabase.channel(`tallies:${pollId}`)
  .on('postgres_changes', { table: 'poll_tallies', filter: `poll_id=eq.${pollId}` }, () => {
    // re-fetch vote_counts
  })
```

---

## Regla general

> **Si una tabla tiene RLS restrictiva en SELECT, los eventos Realtime de `postgres_changes` también quedan restringidos para cada cliente.**

Para exponer cambios en tiempo real sin exponer datos sensibles, el patrón correcto es:

1. Mantener la RLS restrictiva en la tabla con datos sensibles (`votes`)
2. Crear una tabla de agregados/señales con RLS pública (`poll_tallies`)
3. Usar un trigger `SECURITY DEFINER` para mantenerla sincronizada
4. Suscribirse a la tabla pública para Realtime
