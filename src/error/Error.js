class CError extends Error {
  constructor (message, code) {
    super(message)
    this.code = code
  }

  static fromCode (code, message) {
    return new CError(message, code)
  }

  static fromError (error) {
    const e = new CError(error.message, error.code)
    e.cause = error
    return e
  }
}
export default CError
