export default {
  nav: {
    lastPolls: 'Last polls',
    createPoll: 'Create Poll',
    home: 'Home',
    lightMode: 'Light mode',
    darkMode: 'Dark mode',
    installApp: 'Install app'
  },
  pwa: {
    installPrompt: 'Install QuickPoll for quick access'
  },
  home: {
    title: 'Instant polls, real results',
    subtitle: 'No account, no paywall. Create a poll in seconds and share it with anyone.',
    createBtn: 'Create a Poll',
    features: {
      anonymous: { label: 'No account needed', desc: 'Free forever, no sign-up' },
      blind: { label: 'Live results', desc: 'Watch votes come in real time' },
      selfDestruct: { label: 'Everything included', desc: 'QR, embed, CSV — all free' }
    }
  },
  create: {
    pageTitle: 'Create Poll',
    title: 'Create a Poll',
    subtitle: 'Add a title and at least two options to get started.',
    titleLabel: 'Title',
    optionLabel: 'Option {{n}}',
    addOption: 'Add Option',
    addImage: 'Add image',
    durationNote: 'Voting open for <b>{{min}} min</b> after creation.',
    durationLabel: 'Voting duration',
    durationOption: '{{min}} min',
    durationOptions: {
      15: { label: 'Quick', time: '15m' },
      30: { label: 'Normal', time: '30m' },
      60: { label: 'Long', time: '1h' }
    },
    pollTypeLabel: 'Poll type',
    pollTypeMultiple: 'Multiple choice',
    pollTypeWordCloud: 'Word cloud',
    wordCloudHint: 'Participants will type a word or short phrase. Results appear as a word cloud.',
    advancedOptions: 'Advanced options',
    anonymousLabel: 'Anonymous',
    anonymousPoll: 'No owner — cannot be closed early by anyone',
    blindLabel: 'Blind',
    blindPoll: 'Results hidden until the poll closes',
    selfDestructLabel: 'Self-destruct',
    selfDestructDesc: 'Poll and all data are permanently deleted after closing',
    selfDestructOnClose: 'On close',
    selfDestructHours: '{{n}}h after',
    selfDestructOnCloseWarning: 'Poll data will be deleted immediately on close — results won’t be visible afterwards.',
    customDuration: 'Custom',
    customDurationUntil: 'Until {{date}}',
    descriptionLabel: 'Description (optional)',
    addDescription: 'Add description',
    webhookLabel: 'Webhook URL',
    webhookHint: 'Receive a POST request with results when the poll closes',
    webhookDisabledAnonymous: 'Webhooks are not available for anonymous polls',
    webhookPlaceholder: 'https://hooks.zapier.com/...',
    webhookSecretCopied: 'Copied to clipboard',
    webhookSecretTitle: 'Webhook registered — save these credentials',
    webhookSecretHint: 'The secret is shown only once. Use it to verify incoming requests.',
    createBtn: 'Create Poll',
    confirmTitle: 'Publish poll?',
    confirmBody: 'Once published it cannot be edited.',
    confirmDuration: 'Open for {{label}} · {{time}} — closes at {{closeTime}}',
    termsPrefix: 'I have read and accept the',
    termsLink: 'Terms of Service',
    termsAnd: 'and',
    privacyLink: 'Privacy Policy',
    edit: 'Edit',
    publish: 'Publish',
    successTitle: 'Poll Created',
    successBody: 'Your poll is ready. Share it with others to start collecting votes.',
    close: 'Close',
    viewPoll: 'View Poll',
    errors: {
      titleMin: 'Title must be at least 3 characters',
      titleMax: 'Title must be at most 200 characters',
      optionEmpty: 'Option cannot be empty',
      duplicate: 'Duplicate option',
      fixErrors: 'Please fix the errors above',
      imageType: 'Only image files are allowed',
      imageSize: 'Image must be under 5MB',
      createFailed: 'Failed to create poll',
      webhookInvalid: 'Enter a valid https:// URL'
    }
  },
  poll: {
    voteOn: 'Vote on: {{title}}',
    vote: 'Vote',
    changeVote: 'Change vote',
    changeVoteHint: 'Select another option to change your vote',
    voteHint: 'Select an option and cast your vote!',
    voted: 'You voted',
    closed: 'Poll closed',
    justClosed: 'This poll just closed',
    created: 'Created {{date}}',
    seeResults: 'See results',
    backToVote: 'Back to vote',
    ctaBtn: 'Create your own poll',
    deletingSoon: 'Deleting soon',
    deletingAt: 'Deletes at {{time}}',
    blindActive: 'Results hidden — will be revealed when the poll closes',
    blindLabel: 'Blind',
    selfDestructLabel: 'Self-destruct',
    noVotesYet: 'No votes yet',
    wordCloudPlaceholder: 'Type a word or short phrase…',
    wordCloudViewCloud: 'Cloud',
    wordCloudViewList: 'List',
    wordCloudSend: 'Send',
    wordCloudUpdate: 'Update',
    closePoll: 'Close poll',
    closedByAuthor: 'Poll closed',
    closeConfirmTitle: 'Close poll?',
    closeConfirmBody: 'This will immediately stop voting. This action cannot be undone.',
    extendSuccess: 'Poll extended',
    extendPoll: 'Extend poll',
    extendConfirmTitle: 'Extend poll?',
    extendConfirmBody: 'Add more time to keep voting open.',
    showMore: 'Show more',
    showLess: 'Show less'
  },
  share: {
    copyLink: 'Copy poll link',
    copyBars: 'Copy as bar chart',
    copyPie: 'Copy as pie chart',
    downloadCSV: 'Download CSV',
    shareX: 'Share on X',
    shareWhatsApp: 'Share on WhatsApp',
    copied: 'link copied to clipboard',
    copiedEmbed: 'embed code copied to clipboard',
    voteText: 'Vote on this poll!',
    embedPoll: 'Embed poll',
    presentMode: 'Present mode',
    qrCode: 'QR Code',
    downloadQR: 'Download PNG'
  },
  time: {
    minLeft: '{{n}} min left',
    secLeft: '{{n}}s left',
    hourLeft: '{{h}}h {{m}}m left',
    dayLeft: '{{d}}d {{h}}h left',
    justNow: 'Just now',
    minsAgo: '{{n}}m ago',
    hoursAgo: '{{n}}h ago',
    voted: 'voted'
  },
  chart: {
    votes: 'votes',
    sortAsc: 'Sort ascending'
  },
  mock: {
    title: 'Best programming language?',
    images: 'Images',
    voteTooltip: 'Try it! Cast your vote',
    tryIt: 'Try it out',
    reset: 'Reset'
  },
  error: {
    tryAgain: 'Try going back or refreshing the page.',
    goHome: 'Go home',
    pollNotFoundHint: 'This poll does not exist or the link is incorrect.',
    createNew: 'Create a poll'
  },
  terms: {
    pageTitle: 'Terms of Service',
    description: 'Read the Terms of Service for QuickPoll.'
  },
  privacy: {
    pageTitle: 'Privacy Policy',
    description: 'Read the Privacy Policy for QuickPoll.'
  },
  status: {
    up: 'Operational',
    down: 'Degraded',
    banner: 'Some services may be experiencing issues. We are working to resolve them.'
  },
  footer: {
    madeBy: 'Made by'
  },
  common: {
    cancel: 'Cancel'
  },
  errors: {
    15: 'poll not found',
    16: 'poll closed',
    17: 'failed to load poll',
    'not-found': 'page not found',
    'permission-denied': "you don't have permission to do that",
    unavailable: 'service is temporarily unavailable, please try again',
    unauthenticated: 'authentication failed, please refresh the page'
  }
}
