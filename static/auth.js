/**
 * LocalX demo directory — instance maps to Omni userAttributes.company_name
 * (access filter on line_item_report.instance_name).
 */
window.LX_INSTANCES = [
  { id: 'audacy', name: 'Audacy', region: 'National', defaultUser: { name: 'Holly Schomann', title: 'Campaign Manager' } },
  { id: 'locality', name: 'Locality', region: 'Platform', defaultUser: { name: 'Adam Stohs', title: 'Operations' } },
  { id: 'pulse-ott', name: 'Pulse OTT', region: 'OTT', defaultUser: { name: 'Jordan Lee', title: 'Account Executive' } },
  { id: 'cox-media', name: 'Cox Media Group', region: 'Broadcast', defaultUser: { name: 'Sam Rivera', title: 'Planner' } },
  { id: 'townsquare', name: 'Townsquare Media', region: 'Radio', defaultUser: { name: 'Alex Chen', title: 'CSM' } },
  { id: 'nexstar', name: 'Nexstar', region: 'Broadcast', defaultUser: { name: 'Taylor Brooks', title: 'Ops Strategist' } },
  { id: 'screenvision', name: 'Screenvision Media', region: 'Cinema', defaultUser: { name: 'Riley Quinn', title: 'Analyst' } },
  { id: 'mcclatchy', name: 'McClatchy', region: 'Publishing', defaultUser: { name: 'Casey Morgan', title: 'Campaign Manager' } },
  { id: 'entravision', name: 'Entravision', region: 'Hispanic', defaultUser: { name: 'Morgan Diaz', title: 'AE' } },
  { id: 'all', name: 'All Instances (Admin)', region: 'Unfiltered', defaultUser: { name: 'Andrew Barnish', title: 'Admin' }, unfiltered: true },
]

window.LX_ROLES = [
  'Campaign Manager',
  'Account Executive',
  'Operations',
  'Planner',
  'CSM',
  'Leadership / Admin',
]

window.LX_SESSION_KEY = 'localitySession'

window.lxReadSession = function () {
  try {
    var raw = sessionStorage.getItem(window.LX_SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch (e) {
    return null
  }
}

window.lxSaveSession = function (session) {
  sessionStorage.setItem(window.LX_SESSION_KEY, JSON.stringify(session))
}

window.lxClearSession = function () {
  sessionStorage.removeItem(window.LX_SESSION_KEY)
  sessionStorage.removeItem('localityOmniEmbedUrl')
  sessionStorage.removeItem('localityManualEmbed')
}

window.lxInitials = function (name) {
  if (!name) return '?'
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(function (p) {
      return p[0].toUpperCase()
    })
    .join('')
}

window.lxFindInstance = function (id) {
  return window.LX_INSTANCES.find(function (u) {
    return u.id === id
  })
}
