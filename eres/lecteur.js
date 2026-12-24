// Reads one era's exported JSON (`era:export`) and draws it. Shared by every `eres/<slug>/index.html`; routes live after the `#`.
// Every name in the files was typed by a player, so text only ever reaches the page as a text node, never as HTML.

const root = document.getElementById('lecteur')
const nav = document.getElementById('salles')
const files = document.getElementById('fichiers')

/* ---- the page's small parts ---- */

const h = (tag, props, ...children) => {
  const element = document.createElement(tag)

  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === undefined || value === null || value === false) continue
    if (key.startsWith('on')) element.addEventListener(key.slice(2), value)
    else element.setAttribute(key, value === true ? '' : value)
  }

  element.append(...children.flat(Infinity).filter((one) => one !== null && one !== undefined && one !== false))

  return element
}

const svg = (tag, props, ...children) => {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag)

  for (const [key, value] of Object.entries(props)) element.setAttribute(key, value)
  element.append(...children)

  return element
}

const held = new Map()

const load = (path) => {
  if (!held.has(path)) {
    held.set(
      path,
      fetch(path).then((answer) => {
        if (!answer.ok) throw new Error(`${path}: ${answer.status}`)

        return answer.json()
      }),
    )
    held.get(path).catch(() => held.delete(path))
  }

  return held.get(path)
}

/* ---- how a figure is said ---- */

const fixed = (value, digits) => {
  const [whole, rest] = Math.abs(value).toFixed(digits).split('.')
  const spaced = whole.replace(/\B(?=(\d{3})+$)/g, '\u00a0')

  return `${value < 0 && Number(value.toFixed(digits)) !== 0 ? '-' : ''}${spaced}${rest === undefined ? '' : `.${rest}`}`
}

const num = (value) => (value === null || value === undefined ? '—' : fixed(value, Number.isInteger(value) ? 0 : 2))
const pct = (share) => (share === null || share === undefined ? '—' : `${Math.round(share * 100)}%`)
const rate = (part, whole) => (whole ? pct(part / whole) : '—')
const count = (value, one, many) => `${num(value)}\u00a0${Math.abs(value) < 2 ? one : many}`

let dictionary
let dates = []

const statName = (stat) => dictionary.stats[stat]?.nom ?? stat
const statSaid = (stat, value) => {
  const unit = dictionary.stats[stat]?.unite

  return value === null || value === undefined ? '—' : unit === 'fraction de 0 à 1' ? pct(value) : unit === 'moyenne' ? fixed(value, 2) : num(value)
}
const recordSaid = (record, value) => (/^closest/.test(record) ? `${fixed(Math.abs(value - 1) * 100, 2)}%` : num(value))

const dateOf = (day) => {
  const known = dates.findLast(([from]) => from <= day)

  return known === undefined ? null : new Date(`${known[1]}T12:00:00`).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' })
}
const dayName = (day) => (day === null || day === undefined ? '—' : h('span', { title: dateOf(day) }, `jour ${num(day)}`))

const FAMILIES = {
  combat: 'Combat',
  war: 'Guerre',
  rivalry: 'Rivalités',
  magic: 'Magie',
  intel: 'Espionnage',
  theft: 'Vol',
  army: 'Armée',
  economy: 'Économie',
  council: 'Conseillers',
  kingdom: 'Royaume',
  crown: 'Couronne',
  oddity: 'Insolite',
}
const ACTS = { attack: 'Attaques', spell: 'Sorts sur les autres', theft: 'Vols', own: 'Sorts sur soi', royal: 'Sorts royaux' }
const CHOICES = { building: 'Bâtiments', unit: 'Troupes', science: 'Sciences', guild: 'Guildes', circle: 'Cercles de magie' }
const UNITS = {
  or: 'or',
  gold: 'or',
  bois: 'bois',
  wood: 'bois',
  nourriture: 'nourriture',
  food: 'nourriture',
  goods: 'ressources',
  acres: 'acres',
  peasants: 'paysans',
  peasantsReceived: 'paysans reçus',
  population: 'paysans',
  buildings: 'bâtiments',
  units: 'unités',
  experience: 'expérience',
  concentration: 'concentration',
  chevaux: 'chevaux',
  trebuchets: 'trébuchets',
  onagres: 'onagres',
  armures: 'armures',
}
const VERDICTS = { victoire: 'Victoire', defaite: 'Défaite', avantage: 'Avantage', revers: 'Revers', egalite: 'Égalité' }
const BANDS = { apprentice: 'Apprenti', journeyman: 'Compagnon', veteran: 'Vétéran', master: 'Maître', divine: 'Divin' }
const DOMAINS = { economique: 'Économique', militaire: 'Militaire', mage: 'Mage', voleur: 'Voleur' }
const WEEKDAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']

/** High places nobody boasts about, as the game's own stats pages leave them out of a lordship's best. */
const PLAIN = new Set(
  `efficiencyWasted efficiencyFullDays concentrationWasted concentrationFullDays attacksSuffered suicideAttacks dishonourableAttacks
  lossStreak targetSize acresLost raidGoldLost unitsLost sentinellesLost guerriersLost archersLost elitesLost horsesLost thievesLost
  thievesLostStealing reputationLow intraMade intraAcresDestroyed intraAcresLost intraFavourite favouriteVictim worstEnemy
  fiercestDuel favouriteAttack favouriteSpell favouriteTheft favouriteOwnSpell spiedOn crownings kingdomMoves exodesMade everMembers
  daysVerrou tributesPaid royalReceived warsLost warsReceived warAcresLost warUnitsLost wallsLost enginesLost spellsReceived
  spellBuildingsLost spellUnitsLost cursesPeak theftsSuffered theftsIntercepted theftsUnmasked goldRobbed woodRobbed foodRobbed
  peasantsLostToThieves horsesLostToThieves enginesLostToThieves buildingsBurnedLost unitsSabotagedLost unitsDisbanded foodSpoiled
  demolished contaminated aidReceived aidGoldReceived aidWoodReceived aidFoodReceived starved peasantsFled desertions beggarsPeak
  vigilantDays orders refusals tavernBets advisersDismissed advisersLost divineGifts longestPeace maxDayDrop`.split(/\s+/),
)
/** A rate is ranked only from so many tries, counted by another stat. */
const TRIES = {
  winRate: 'attacksMade',
  repelRate: 'attacksSuffered',
  spellRate: 'spellsCast',
  ownSpellRate: 'ownSpellsCast',
  theftRate: 'thefts',
  theftDefenceRate: 'theftsSuffered',
  spyingRate: 'spyingMade',
  tavernWinRate: 'tavernBets',
}

const amountSaid = (amount, unit) => (unit === null || !amount ? '—' : `${num(amount)}\u00a0${UNITS[unit] ?? unit}`)

/* ---- links and fittings ---- */

/** Which pages exist, filled once the lists are read. */
const known = { acts: new Set(), lordships: new Set(), kingdoms: new Set() }

const link = (path, text) => h('a', { href: `#/${path}` }, text)
const party = (one) => {
  if (one === null || one === undefined) return '—'
  if (one.kind === 'lordship') return link(`seigneuries/${one.id}`, one.name)
  if (one.kind === 'kingdom') return link(`royaumes/${one.id}`, one.name)

  return one.name
}
const raceLink = (race) => (race === null || race === undefined ? '—' : link(`races/${race.ref}`, race.name))
/** A favourite spell on oneself is noted under `spell`, though its page is filed under `own`. */
const actLink = (act) => {
  const key = [act.family, 'own'].map((family) => `${family}-${act.key}`).find((one) => known.acts.has(one))

  return key === undefined ? act.label : link(`actions/${key}`, act.label)
}
const banner = (file, name) => (file ? h('img', { class: 'banniere', src: file, alt: `Bannière: ${name}`, loading: 'lazy' }) : null)

const section = (title, ...children) => h('section', {}, h('h2', {}, title), ...children)
const note = (...text) => h('p', { class: 'mot' }, ...text)
const tiles = (rows) =>
  h(
    'dl',
    { class: 'tuiles' },
    rows.map(([label, value]) => h('div', {}, h('dt', {}, label), h('dd', {}, value))),
  )
const fold = (title, open, ...children) => h('details', { open }, h('summary', {}, title), ...children)

const SHOWN = 25
const FILTER_FROM = 15
const folded = (text) =>
  String(text)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()

/** A column is `{ label, at, cell?, text? }`: `at` is what it sorts and filters by, `text` keeps words to the left. */
const table = (columns, rows, { sort, desc = true, ranked = false, all = false } = {}) => {
  if (rows.length === 0) return note('Rien à montrer.')

  let by = sort ?? null
  let down = desc
  let wide = all
  let sought = ''
  const body = h('tbody', {})
  const more = h('button', { type: 'button', class: 'plus', onclick: () => ((wide = !wide), draw()) })
  const heads = columns.map((column, at) =>
    h(
      'th',
      { scope: 'col', class: column.text ? 'mots' : null },
      h('button', { type: 'button', onclick: () => ((down = by === at ? !down : !column.text), (by = at), draw()) }, column.label),
    ),
  )

  const draw = () => {
    const kept = rows.filter((row) => sought === '' || columns.some((column) => column.text && folded(column.at(row) ?? '').includes(sought)))
    const sorted =
      by === null
        ? kept
        : kept.toSorted((a, b) => {
            const [one, two] = [columns[by].at(a), columns[by].at(b)]

            if (one === two) return 0
            if (one === null || one === undefined) return 1
            if (two === null || two === undefined) return -1

            return (typeof one === 'string' ? one.localeCompare(two, 'fr') : one - two) * (down ? -1 : 1)
          })
    const drawn = wide ? sorted : sorted.slice(0, SHOWN)

    body.replaceChildren(
      ...drawn.map((row, place) =>
        h(
          'tr',
          {},
          ranked && h('td', { class: 'rang' }, String(place + 1)),
          columns.map((column) => h('td', { class: column.text ? 'mots' : null }, column.cell ? column.cell(row) : (column.at(row) ?? '—') === '—' ? '—' : column.text ? column.at(row) : num(column.at(row)))),
        ),
      ),
    )
    heads.forEach((head, at) => {
      if (at === by) head.setAttribute('aria-sort', down ? 'descending' : 'ascending')
      else head.removeAttribute('aria-sort')
    })
    more.hidden = sorted.length <= SHOWN || all
    more.textContent = wide ? 'Montrer moins' : `Tout montrer (${num(sorted.length)})`
  }

  draw()

  return h(
    'div',
    { class: 'tableau' },
    rows.length > FILTER_FROM &&
      columns.some((column) => column.text) &&
      h('input', { type: 'search', placeholder: 'Filtrer par nom', 'aria-label': 'Filtrer par nom', oninput: (event) => ((sought = folded(event.target.value.trim())), draw()) }),
    h('div', { class: 'defile', tabindex: 0 }, h('table', {}, h('thead', {}, h('tr', {}, ranked && h('th', { class: 'rang', scope: 'col' }, 'Rang'), heads)), body)),
    more,
  )
}

const WIDE = 720
const TALL = 200

/** One series over the era's days, with the day under the pointer read out below it. */
const curve = (title, points) => {
  const known = points.filter(([, value]) => value !== null)

  if (known.length < 2) return null

  /* A phone draws the same box at half the size, with larger figures in its margins. */
  const PAD = matchMedia('(max-width: 640px)').matches ? { left: 104, right: 12, top: 16, bottom: 32 } : { left: 64, right: 12, top: 12, bottom: 26 }
  const last = known.at(-1)[0]
  const first = known[0][0]
  const top = Math.max(...known.map(([, value]) => value)) || 1
  const x = (day) => PAD.left + ((day - first) / (last - first || 1)) * (WIDE - PAD.left - PAD.right)
  const y = (value) => TALL - PAD.bottom - (value / top) * (TALL - PAD.top - PAD.bottom)
  const read = h('figcaption', { 'aria-live': 'off' })
  const dot = svg('circle', { r: 4, class: 'point' })
  const say = ([day, value]) => {
    read.replaceChildren(`${title}: `, h('strong', {}, num(value)), ` au jour ${num(day)}${dateOf(day) === null ? '' : `, le ${dateOf(day)}`}`)
    dot.setAttribute('cx', x(day))
    dot.setAttribute('cy', y(value))
  }
  const text = (at, down, anchor, said) => {
    const element = svg('text', { x: at, y: down, 'text-anchor': anchor })

    element.textContent = said

    return element
  }
  const chart = svg(
    'svg',
    { viewBox: `0 0 ${WIDE} ${TALL}`, role: 'img', 'aria-label': `${title}: ${num(known[0][1])} au début, ${num(known.at(-1)[1])} à la fin, ${num(top)} au plus haut` },
    ...[0, 0.5, 1].flatMap((share) => [
      svg('line', { x1: PAD.left, x2: WIDE - PAD.right, y1: y(top * share), y2: y(top * share), class: 'repere' }),
      text(PAD.left - 8, y(top * share) + 4, 'end', num(Math.round(top * share))),
    ]),
    text(PAD.left, TALL - 6, 'start', `jour ${num(first)}`),
    text(WIDE - PAD.right, TALL - 6, 'end', `jour ${num(last)}`),
    svg('polyline', { points: known.map(([day, value]) => `${x(day).toFixed(1)},${y(value).toFixed(1)}`).join(' '), class: 'trait' }),
    dot,
  )

  chart.addEventListener('pointermove', (event) => {
    const box = chart.getBoundingClientRect()
    const day = first + ((((event.clientX - box.left) / box.width) * WIDE - PAD.left) / (WIDE - PAD.left - PAD.right)) * (last - first)

    say(known.reduce((near, point) => (Math.abs(point[0] - day) < Math.abs(near[0] - day) ? point : near)))
  })
  say(known.at(-1))

  return h('figure', { class: 'courbe' }, h('h3', {}, title), chart, read)
}

/** What a figure's note adds: against whom, with what, when. */
const noteSaid = (one) => {
  if (!one) return null

  const parts = [
    one.act && actLink(one.act),
    one.named && one.named,
    one.resource && (UNITS[one.resource] ?? one.resource),
    one.against && ['contre ', party(one.against)],
    one.between && `de ${num(one.between[0])} à ${num(one.between[1])}`,
    one.day !== null && one.day !== undefined && dayName(one.day),
  ].filter(Boolean)

  return parts.length === 0 ? null : h('span', { class: 'precision' }, parts.flatMap((part, at) => (at === 0 ? [part] : [', ', part])))
}

const figuresByFamily = (figures, { medians, ranked = true } = {}) => {
  const families = Map.groupBy(
    Object.entries(figures).filter(([, one]) => one.value !== null && one.value !== 0),
    ([stat]) => dictionary.stats[stat]?.famille ?? 'oddity',
  )

  return Object.keys(FAMILIES)
    .filter((family) => families.has(family))
    .map((family, at) =>
      fold(
        FAMILIES[family],
        at === 0,
        table(
          [
            {
              label: 'Statistique',
              text: true,
              at: ([stat]) => statName(stat),
              cell: ([stat, one]) => [h('span', { title: dictionary.stats[stat]?.calcul }, statName(stat)), noteSaid(one.note)],
            },
            { label: 'Total', at: ([, one]) => one.value, cell: ([stat, one]) => statSaid(stat, one.value) },
            ...(ranked ? [{ label: 'Rang', at: ([, one]) => one.rank }] : []),
            ...(medians ? [{ label: 'Médiane', at: ([stat]) => medians[stat], cell: ([stat]) => statSaid(stat, medians[stat]) }] : []),
          ],
          families.get(family),
          { all: true },
        ),
      ),
    )
}

const actsTable = (acts) =>
  Object.keys(ACTS).flatMap((family) => {
    const own = acts.filter(({ act }) => act.family === family)

    return own.length === 0
      ? []
      : [
          fold(
            ACTS[family],
            false,
            table(
              [
                { label: 'Action', text: true, at: ({ act }) => act.label, cell: ({ act }) => actLink(act) },
                { label: 'Faites', at: (one) => one.made },
                { label: 'Réussies', at: (one) => one.landed },
                { label: 'Taux', at: (one) => one.landed / one.made, cell: (one) => rate(one.landed, one.made) },
              ],
              own,
              { sort: 1 },
            ),
          ),
        ]
  })

const recordsTable = (records, { holder = true } = {}) =>
  table(
    [
      {
        label: 'Record',
        text: true,
        at: (one) => dictionary.records[one.record]?.nom ?? one.record,
        cell: (one) => [h('span', { title: dictionary.records[one.record]?.calcul }, dictionary.records[one.record]?.nom ?? one.record), noteSaid(one.note)],
      },
      ...(holder
        ? [
            { label: 'Seigneurie', text: true, at: (one) => one.holder.name, cell: (one) => party(one.holder) },
            { label: 'Race', text: true, at: (one) => one.race?.name, cell: (one) => raceLink(one.race) },
          ]
        : []),
      { label: 'Valeur', at: (one) => one.value, cell: (one) => recordSaid(one.record, one.value) },
      { label: 'Place', at: (one) => one.place },
    ],
    records,
    holder ? {} : { sort: 2, desc: false, all: true },
  )

const giftsTable = (gifts) =>
  gifts.length === 0
    ? null
    : fold(
        'Les cadeaux des dieux',
        false,
        table(
          [
            { label: 'Cadeau', text: true, at: (one) => one.name ?? (one.kind === 'science' ? 'Un niveau de science' : one.kind) },
            { label: 'Fois', at: (one) => one.times },
            { label: 'Quantité', at: (one) => one.amount || null },
          ],
          gifts,
          { all: true },
        ),
      )

const warsTable = (wars) =>
  table(
    [
      { label: 'Début', at: (one) => one.starts, cell: (one) => link(`guerres/${one.id}`, `jour ${num(one.starts)}`) },
      { label: 'Fin', at: (one) => one.endedOn },
      { label: 'Déclarée par', text: true, at: (one) => one.sides.declarer.kingdom.name, cell: (one) => sideCell(one.sides.declarer) },
      { label: 'Contre', text: true, at: (one) => one.sides.receiver.kingdom.name, cell: (one) => sideCell(one.sides.receiver) },
      { label: 'Acres pris', at: (one) => one.sides.declarer.acresTaken + one.sides.receiver.acresTaken },
      { label: 'Soldats tués', at: (one) => one.sides.declarer.unitsKilled + one.sides.receiver.unitsKilled },
    ],
    wars,
    { sort: 0, desc: false },
  )
const sideCell = (side) => [party(side.kingdom), h('span', { class: `precision ${side.verdict}` }, VERDICTS[side.verdict] ?? side.verdict)]

/** The chronicles are plain paragraphs with `**names**`. */
const prose = (text) =>
  text.split(/\n{2,}/).map((paragraph) => h('p', {}, paragraph.split(/\*\*(.+?)\*\*/).map((part, at) => (at % 2 === 1 ? h('strong', {}, part) : part))))

/* ---- the rooms ---- */

const summary = async () => {
  const [totals, overview] = await Promise.all([load('totals.json'), load('overview.json')])
  const { detail, figures } = totals
  const said = (stat) => statSaid(stat, figures[stat]?.value)
  const busiest = Object.groupBy(detail.hours, ({ weekday }) => weekday)

  return [
    tiles([
      ['Seigneuries à la fin', num(detail.players)],
      ['Fondées en tout', num(detail.founded)],
      ['Royaumes', num(detail.kingdoms)],
      ['Guerres', num(detail.wars)],
      ['Attaques', said('attacksMade')],
      ['Acres pris', said('acresTaken')],
      ['Acres explorés', said('acresExplored')],
      ['Sorts sur les autres', said('spellsCast')],
      ['Vols', said('thefts')],
      ['Or volé', said('goldStolen')],
      ['Soldats tués', said('unitsKilled')],
      ['Ordres donnés', said('orders')],
    ]),
    detail.busiestDay &&
      note(
        'La plus grosse journée de combat: ',
        dayName(detail.busiestDay.day),
        `, avec ${count(detail.busiestDay.attacks, 'attaque', 'attaques')} et ${count(detail.busiestDay.acres, 'acre pris', 'acres pris')}.`,
      ),
    section(
      'Semaine par semaine',
      table(
        [
          { label: 'Jours', at: (one) => one.from, cell: (one) => `${num(one.from)}\u00a0à\u00a0${num(one.to)}` },
          ...['attacksMade', 'acresTaken', 'unitsKilled', 'spellsCast', 'thefts', 'goldStolen'].map((stat) => ({
            label: statName(stat),
            at: (one) => one.values[stat],
          })),
        ],
        detail.weeks,
        { all: true },
      ),
    ),
    section(
      'Les ordres par jour de la semaine',
      table(
        [
          { label: 'Jour', at: ([day]) => Number(day), cell: ([day]) => WEEKDAYS[Number(day)] },
          ...[
            ['Ordres', 'orders'],
            ['Attaques', 'attacks'],
            ['Sorts', 'spells'],
            ['Vols', 'thefts'],
          ].map(([label, key]) => ({ label, at: ([, hours]) => hours.reduce((sum, one) => sum + one[key], 0) })),
        ],
        Object.entries(busiest),
        { all: true },
      ),
    ),
    section('Tous les totaux de l’ère', figuresByFamily(figures, { ranked: false }), giftsTable(totals.gifts)),
    note(`Les statistiques comptent ${count(overview.lordships.length, 'seigneurie', 'seigneuries')} et s’arrêtent au jour ${num(overview.cutoffDay)}.`),
  ]
}

const BOARDS = ['acre', 'valeur', 'militaire', 'mage', 'voleur', 'general-offensif', 'general-defensif', 'attaque', 'gain', 'royaume', 'royaume-vic', 'race']

const boards = async () => {
  const [arsenal, ...lists] = await Promise.all([load('arsenal.json'), ...BOARDS.map((board) => load(`boards/${board}.json`))])
  const attacks = new Map(arsenal.filter(({ act }) => act.family === 'attack').map(({ act }) => [act.key, act.label]))
  const kingdoms = new Set((await load('overview.json')).kingdoms)

  return lists.flat().map((board, at) =>
    fold(
      board.groupe ? `${board.titre}: ${board.groupe}` : board.titre,
      at === 0,
      table(
        board.colonnes.map((column, place) => ({
          label: column.entete,
          text: board.lignes.some(({ valeurs }) => typeof valeurs[place] === 'string'),
          at: ({ valeurs }) => (column.cle === 'attackType' ? (attacks.get(valeurs[place]) ?? valeurs[place]) : valeurs[place]),
          cell: (row) => {
            const value = row.valeurs[place]
            const id = row.lordshipIds?.[place]

            if (id !== undefined && known.lordships.has(id)) return link(`seigneuries/${id}`, value)
            if (column.cle === 'kingdomName' && kingdoms.has(row.id)) return link(`royaumes/${row.id}`, value)
            if (column.cle === 'address' && kingdoms.has(value)) return link(`royaumes/${value}`, value)
            if (column.cle === 'attackType') return attacks.get(value) ?? value

            return typeof value === 'number' ? num(value) : (value ?? '—')
          },
        })),
        board.lignes,
        { ranked: true },
      ),
    ),
  )
}

const leaders = async () => {
  const families = await Promise.all(Object.keys(FAMILIES).map(async (family) => [family, await load(`leaders/${family}.json`)]))
  const { minimums } = await load('overview.json')

  return [
    note('Les cinq premières seigneuries de chaque statistique.'),
    families
      .filter(([, stats]) => stats.length > 0)
      .map(([family, stats], at) =>
        fold(
          FAMILIES[family],
          at === 0,
          h(
            'div',
            { class: 'meneurs' },
            stats
              .filter(({ first }) => first.length > 0)
              .map(({ stat, first }) =>
                h(
                  'section',
                  {},
                  h('h3', { title: dictionary.stats[stat]?.calcul }, statName(stat)),
                  minimums[TRIES[stat]] && h('p', { class: 'precision' }, `Minimum: ${num(minimums[TRIES[stat]])} (${statName(TRIES[stat]).toLowerCase()})`),
                  h(
                    'ol',
                    {},
                    first.map((one) => h('li', {}, h('span', {}, `${one.rank}. `, party(one.lordship), noteSaid(one.note)), h('b', {}, statSaid(stat, one.value)))),
                  ),
                ),
              ),
          ),
        ),
      ),
  ]
}

const records = async () => {
  const totals = await load('totals.json')
  const groups = Map.groupBy(totals.records, ({ record }) => record)

  return [
    note('Les meilleurs coups de l’ère, un par un.'),
    h(
      'div',
      { class: 'meneurs' },
      [...groups].map(([record, held]) =>
        h(
          'section',
          {},
          h('h3', {}, dictionary.records[record]?.nom ?? record),
          dictionary.records[record]?.calcul && h('p', { class: 'precision' }, dictionary.records[record].calcul),
          h(
            'ol',
            {},
            held.slice(0, 5).map((one) => h('li', {}, h('span', {}, `${one.place}. `, party(one.holder), noteSaid(one.note)), h('b', {}, recordSaid(record, one.value)))),
          ),
        ),
      ),
    ),
  ]
}

const lordships = async () => {
  const [{ lordships: all }, world] = await Promise.all([load('overview.json'), load('world.json')])
  const seats = new Map(world.seats.map((seat) => [seat.id, seat]))

  return table(
    [
      { label: 'Seigneurie', text: true, at: (one) => one.name, cell: (one) => party(one) },
      { label: 'Race', text: true, at: (one) => one.race.name, cell: (one) => raceLink(one.race) },
      {
        label: 'Royaume',
        text: true,
        at: (one) => one.kingdom,
        cell: (one) => {
          const seat = seats.get(one.id)
          const key = seat && `${seat.address.region}:${seat.address.kingdom}`

          return one.kingdom && key && known.kingdoms.has(key) ? link(`royaumes/${key}`, one.kingdom) : (one.kingdom ?? '—')
        },
      },
      { label: 'Acres', at: (one) => seats.get(one.id)?.acres },
    ],
    all,
    { sort: 3 },
  )
}

const lordship = async (id) => {
  const one = await load(`lordships/${id}.json`)
  const best = Object.entries(one.figures)
    .filter(([stat, { rank }]) => rank !== null && rank <= 3 && !PLAIN.has(stat))
    .toSorted(([, a], [, b]) => a.rank - b.rank)

  return {
    title: one.lordship.name,
    body: [
      h('p', { class: 'sous-titre' }, raceLink(one.race), one.kingdom ? [' · ', party(one.kingdom)] : ' · sans royaume'),
      tiles([
        ['Acres au sommet', num(one.figures.acresPeak?.value)],
        ['Attaques gagnées', `${num(one.figures.attacksWon?.value ?? 0)} sur ${num(one.figures.attacksMade?.value ?? 0)}`],
        ['Acres pris', num(one.figures.acresTaken?.value ?? 0)],
        ['Acres perdus', num(one.figures.acresLost?.value ?? 0)],
        ['Cercles', one.circles.map(({ name }) => name).join(', ') || '—'],
        ['Guilde', one.guilds.map(({ name }) => name).join(', ') || '—'],
      ]),
      curve('Acres', one.curve),
      curve('Armée', one.curves.army),
      curve('Expérience du mage', one.curves.mageExperience),
      curve('Niveaux de science', one.curves.sciences),
      best.length > 0 &&
        section(
          'Sur le podium de l’ère',
          h('ul', { class: 'podium' }, best.map(([stat, { rank, value }]) => h('li', {}, h('b', {}, rank === 1 ? '1re place' : `${rank}e place`), ` ${statName(stat)} (${statSaid(stat, value)})`))),
        ),
      one.records.length > 0 && section('Ses records', recordsTable(one.records, { holder: false })),
      section('Ses statistiques', note('La médiane est celle de toutes les seigneuries de l’ère.'), figuresByFamily(one.figures, { medians: one.medians }), actsTable(one.acts), giftsTable(one.gifts)),
      one.wars.length > 0 && section('Ses guerres', warsTable(one.wars)),
      section(
        'Son parcours',
        table(
          [
            { label: 'Royaume', text: true, at: (stay) => stay.kingdom?.name, cell: (stay) => party(stay.kingdom) },
            { label: 'Arrivée', at: (stay) => stay.from, cell: (stay) => dayName(stay.from) },
            { label: 'Départ', at: (stay) => stay.to, cell: (stay) => dayName(stay.to) },
            { label: 'Jours', at: (stay) => stay.days },
          ],
          one.stays,
          { all: true },
        ),
      ),
      one.services.length > 0 &&
        section(
          'Ses conseillers',
          table(
            [
              { label: 'Conseiller', text: true, at: (service) => service.adviser },
              { label: 'Engagé', at: (service) => service.from, cell: (service) => dayName(service.from) },
              { label: 'Parti', at: (service) => service.to, cell: (service) => (service.to === null ? 'jamais' : dayName(service.to)) },
              { label: 'Jours', at: (service) => service.days },
            ],
            one.services,
          ),
        ),
    ],
  }
}

const kingdoms = async () => {
  const world = await load('world.json')
  const seats = Map.groupBy(world.seats, ({ address }) => `${address.region}:${address.kingdom}`)
  const regions = Map.groupBy(
    world.kingdoms.filter(({ address }) => known.kingdoms.has(`${address.region}:${address.kingdom}`)),
    ({ address }) => address.region,
  )

  return [...regions].map(([region, own]) =>
    section(
      `Région ${region}`,
      h(
        'div',
        { class: 'royaumes' },
        own.map(({ address, name, banner: file }) => {
          const key = `${address.region}:${address.kingdom}`
          const members = seats.get(key) ?? []

          return h(
            'a',
            { class: 'royaume', href: `#/royaumes/${key}` },
            file ? banner(file, name) : h('span', { class: 'sans-banniere' }, key),
            h('strong', {}, name),
            h('span', {}, `${key} · ${count(members.length, 'seigneurie', 'seigneuries')} · ${count(members.reduce((sum, one) => sum + one.acres, 0), 'acre', 'acres')}`),
          )
        }),
      ),
    ),
  )
}

const MOMENTS = {
  crowning: () => 'est couronné',
  tribute: (one) => [one.received ? 'verse un tribut à ce royaume' : 'verse un tribut', one.gold !== null && ` de ${num(one.gold)} or`],
  royalSpell: (one) => `lance ${one.spell}`,
}

const kingdom = async (id) => {
  const one = await load(`kingdoms/${id.replace(':', '-')}.json`)
  const { history, crown } = one

  return {
    title: one.kingdom.name,
    body: [
      h('p', { class: 'sous-titre' }, `Royaume ${id}`),
      banner(one.banner, one.kingdom.name),
      tiles([
        ['Acres au sommet', num(one.figures.acresPeak?.value)],
        ['Guerres gagnées', `${num(history?.record.won ?? 0)} sur ${num(history?.record.wars ?? one.wars.length)}`],
        ['Acres pris', num(one.figures.acresTaken?.value ?? 0)],
        ['Acres perdus', num(one.figures.acresLost?.value ?? 0)],
      ]),
      curve('Acres', one.curve),
      section(
        'Ses seigneuries',
        table(
          [
            { label: 'Seigneurie', text: true, at: (member) => member.lordship.name, cell: (member) => party(member.lordship) },
            { label: 'Race', text: true, at: (member) => member.race?.name, cell: (member) => raceLink(member.race) },
            ...['attacksWon', 'acresTaken', 'acresLost', 'unitsKilled', 'spellsLanded', 'theftsSucceeded', 'goldGiven'].map((stat) => ({
              label: statName(stat),
              at: (member) => member.values[stat],
            })),
          ],
          one.members,
          { sort: 3, all: true },
        ),
        crown.residents.length > 0 &&
          fold(
            'Tous ceux qui y ont vécu',
            false,
            table(
              [
                { label: 'Seigneurie', text: true, at: ({ resident }) => resident?.name, cell: ({ resident }) => party(resident) },
                { label: 'Arrivée', at: (stay) => stay.first, cell: (stay) => dayName(stay.first) },
                { label: 'Dernier jour', at: (stay) => stay.last, cell: (stay) => dayName(stay.last) },
                { label: 'Jours', at: (stay) => stay.days },
              ],
              crown.residents,
              { sort: 3 },
            ),
          ),
      ),
      history &&
        history.chapters.length > 0 &&
        section(
          'Son histoire',
          history.chapters.map((chapter, at) =>
            fold(
              h('span', {}, `${chapter.number}. ${chapter.title}`, h('span', { class: 'precision' }, `jours ${num(chapter.fromDay)} à ${num(chapter.toDay)}`)),
              at === 0,
              h('div', { class: 'recit' }, banner(chapter.illumination, one.kingdom.name), prose(chapter.prose)),
            ),
          ),
        ),
      one.wars.length > 0 && section('Ses guerres', warsTable(one.wars)),
      section(
        'Sa couronne',
        crown.kings.length > 0 &&
          table(
            [
              { label: 'Roi', text: true, at: ({ king }) => king?.name, cell: ({ king }) => party(king) },
              { label: 'Jours de règne', at: ({ days }) => days },
            ],
            crown.kings,
            { sort: 1, all: true },
          ),
        crown.moments.length > 0 &&
          fold(
            'Les gestes de la couronne',
            false,
            table(
              [
                { label: 'Jour', at: (moment) => moment.day, cell: (moment) => dayName(moment.day) },
                {
                  label: 'Geste',
                  text: true,
                  at: (moment) => moment.actor?.name,
                  cell: (moment) => [party(moment.actor), ' ', MOMENTS[moment.kind]?.(moment) ?? moment.kind, moment.other && [moment.received ? ', au nom de ' : moment.kind === 'tribute' ? ' à ' : ' sur ', party(moment.other)]],
                },
              ],
              crown.moments,
            ),
          ),
      ),
      one.banners.length > 0 &&
        section(
          'Ses bannières',
          h(
            'div',
            { class: 'royaumes' },
            one.banners.map((flown) =>
              h('figure', {}, banner(flown.file, one.kingdom.name), h('figcaption', {}, flown.king ? `${flown.king}, ` : '', `jours ${num(flown.raisedOn)} à ${num(flown.until)}`)),
            ),
          ),
        ),
      section('Ses statistiques', figuresByFamily(one.figures), giftsTable(one.gifts)),
    ],
  }
}

const wars = async () => {
  const { wars: all, goals, gifts } = await load('wars.json')

  return [
    warsTable(all),
    gifts.length > 0 &&
      fold(
        'Ce que les dieux ont donné aux vainqueurs',
        false,
        table(
          [
            { label: 'Gain', text: true, at: ({ code }) => dictionary.gainsDeGuerre[code] ?? code },
            { label: 'Quantité', at: ({ quantity }) => quantity },
          ],
          gifts,
          { sort: 1, all: true },
        ),
      ),
    goals.length > 0 && note(`Les royaumes ont atteint ${rate(goals.reduce((sum, one) => sum + one.reached, 0), goals.reduce((sum, one) => sum + one.picked, 0))} de leurs objectifs.`),
  ]
}

const SIDES = ['declarer', 'receiver']

const war = async (id) => {
  const one = await load(`wars/${id}.json`)
  const { header, objectives, totals } = one.chronicle
  const tale = (await Promise.all(SIDES.map((side) => load(`kingdoms/${one.sides[side].kingdom.id.replace(':', '-')}.json`).catch(() => null))))
    .map((home, at) => ({ home, chapter: home?.history?.chapters.find((chapter) => chapter.relationIds.includes(id)), side: SIDES[at] }))
    .filter(({ chapter }) => chapter !== undefined)
  const versus = (label, read) => h('tr', {}, h('th', { scope: 'row' }, label), SIDES.map((side) => h('td', {}, read(side))))

  return {
    title: `${header.declarer.name} contre ${header.receiver.name}`,
    body: [
      h('p', { class: 'sous-titre' }, `Déclarée au jour ${num(header.declaredOn)}, commencée au jour ${num(one.starts)}, finie au jour ${num(one.endedOn)} `, one.by === 'temps' ? 'faute de temps' : 'par les objectifs'),
      h(
        'div',
        { class: 'defile', tabindex: 0 },
        h(
          'table',
          { class: 'face' },
          h('thead', {}, h('tr', {}, h('td', {}), SIDES.map((side) => h('th', { scope: 'col' }, banner(header[side].banner, header[side].name), link(`royaumes/${one.sides[side].kingdom.id}`, header[side].name))))),
          h(
            'tbody',
            {},
            versus('Issue', (side) => VERDICTS[one.sides[side].verdict] ?? one.sides[side].verdict),
            versus('Acres au départ', (side) => num(header[side].acresAtDeclaration)),
            versus('Acres à la fin', (side) => num(header[side].acresAtEnd)),
            versus('Acres pris', (side) => num(one.sides[side].acresTaken)),
            versus('Soldats tués', (side) => num(one.sides[side].unitsKilled)),
            versus('Vols réussis', (side) => `${num(totals[side].thefts.succeeded)} sur ${num(totals[side].thefts.count)}`),
            versus('Sorts réussis', (side) => `${num(totals[side].spells.succeeded)} sur ${num(totals[side].spells.count)}`),
          ),
        ),
      ),
      tale.length > 0 &&
        section(
          'Le récit',
          tale.map(({ home, chapter }, at) => fold(`Vu par ${home.kingdom.name}: ${chapter.title}`, at === 0, h('div', { class: 'recit' }, prose(chapter.prose)))),
        ),
      section(
        'Les objectifs',
        table(
          [
            { label: 'Royaume', text: true, at: (goal) => header[goal.side].name },
            { label: 'Objectif', text: true, at: (goal) => goal.label },
            { label: 'Fait', at: (goal) => goal.progress },
            { label: 'Demandé', at: (goal) => goal.target },
            { label: 'Atteint', at: (goal) => Number(goal.reached), cell: (goal) => (goal.reached ? 'oui' : 'non') },
          ],
          SIDES.flatMap((side) => objectives[side].map((goal) => ({ ...goal, side }))),
          { all: true },
        ),
      ),
      section(
        'Les seigneuries',
        table(
          [
            { label: 'Seigneurie', text: true, at: (lord) => lord.lordship.name, cell: (lord) => party(lord.lordship) },
            { label: 'Royaume', text: true, at: (lord) => header[lord.side].name },
            { label: 'Race', text: true, at: (lord) => lord.race?.name, cell: (lord) => raceLink(lord.race) },
            ...['attacksMade', 'attacksWon', 'acresTaken', 'acresLost', 'unitsKilled', 'unitsLost', 'spellsLanded', 'theftsSucceeded'].map((stat) => ({
              label: statName(stat),
              at: (lord) => lord.values[stat] ?? 0,
            })),
          ],
          one.lords,
          { sort: 5, all: true },
        ),
      ),
      SIDES.some((side) => one.gifts[side].length > 0) &&
        section(
          'Les gains',
          table(
            [
              { label: 'Royaume', text: true, at: (gift) => header[gift.side].name },
              { label: 'Gain', text: true, at: (gift) => dictionary.gainsDeGuerre[gift.code] ?? gift.code },
              { label: 'Quantité', at: (gift) => gift.quantity },
            ],
            SIDES.flatMap((side) => one.gifts[side].map((gift) => ({ ...gift, side }))),
            { all: true },
          ),
        ),
    ],
  }
}

const races = async () =>
  table(
    [
      { label: 'Race', text: true, at: (one) => one.race.name, cell: (one) => raceLink(one.race) },
      { label: 'À la fin', at: (one) => one.players },
      { label: 'Fondées', at: (one) => one.founded },
      ...['attacksMade', 'winRate', 'repelRate', 'acresTaken', 'acresLost', 'goldStolen'].map((stat) => ({
        label: statName(stat),
        at: (one) => one.values[stat],
        cell: (one) => statSaid(stat, one.values[stat]),
      })),
    ],
    await load('races.json'),
    { sort: 1, all: true },
  )

const race = async (ref) => {
  const one = await load(`races/${ref}.json`)

  return {
    title: one.race.name,
    body: [
      h('img', { class: 'portrait', src: `${root.dataset.races}/${ref}.png`, alt: '', onerror: (event) => event.target.remove() }),
      tiles([
        ['Seigneuries à la fin', num(one.players)],
        ['Fondées en tout', num(one.founded)],
        ['Attaques gagnées', `${num(one.figures.attacksWon?.value ?? 0)} sur ${num(one.figures.attacksMade?.value ?? 0)}`],
        ['Acres pris', num(one.figures.acresTaken?.value ?? 0)],
      ]),
      section(
        'Ses seigneuries',
        table(
          [
            { label: 'Seigneurie', text: true, at: (member) => member.lordship.name, cell: (member) => party(member.lordship) },
            { label: 'Royaume', text: true, at: (member) => member.kingdom?.name, cell: (member) => party(member.kingdom) },
            { label: 'Acres', at: (member) => member.acres },
            { label: 'Attaques gagnées', at: (member) => member.won },
          ],
          one.lordships,
          { sort: 2 },
        ),
      ),
      section(
        'Contre les autres races',
        table(
          [
            { label: 'Adversaire', text: true, at: (foe) => foe.race.name, cell: (foe) => raceLink(foe.race) },
            { label: 'Attaques menées', at: (foe) => foe.made },
            { label: 'Gagnées', at: (foe) => foe.won / foe.made, cell: (foe) => rate(foe.won, foe.made) },
            { label: 'Acres pris', at: (foe) => foe.taken },
            { label: 'Attaques subies', at: (foe) => foe.suffered },
            { label: 'Repoussées', at: (foe) => foe.held / foe.suffered, cell: (foe) => rate(foe.held, foe.suffered) },
            { label: 'Acres perdus', at: (foe) => foe.lost },
          ],
          one.matchups,
          { sort: 1, all: true },
        ),
      ),
      one.marks.length > 0 &&
        section(
          'Ce qui la distingue',
          table(
            [
              { label: 'Statistique', text: true, at: (mark) => statName(mark.stat) },
              { label: 'Par seigneurie de cette race', at: (mark) => mark.each, cell: (mark) => statSaid(mark.stat, Math.round(mark.each)) },
              { label: 'Toutes races', at: (mark) => mark.everybody, cell: (mark) => statSaid(mark.stat, Math.round(mark.everybody)) },
            ],
            one.marks,
            { all: true },
          ),
        ),
      section(
        'Ses choix',
        table(
          [
            { label: 'Choix', text: true, at: (choice) => choice.name, cell: (choice) => link(`choix/${choice.key}`, choice.name) },
            { label: 'Genre', text: true, at: (choice) => CHOICES[choice.group] },
            { label: 'Seigneuries', at: (choice) => choice.lords },
          ],
          one.choices,
        ),
      ),
      section('Ses statistiques', figuresByFamily(one.figures, { ranked: false }), actsTable(one.acts), giftsTable(one.gifts)),
    ],
  }
}

const actions = async () => {
  const [arsenal, duels] = await Promise.all([load('arsenal.json'), load('duels.json')])

  return [
    Object.keys(ACTS).map((family, at) =>
      fold(
        ACTS[family],
        at === 0,
        table(
          [
            { label: 'Action', text: true, at: ({ act }) => act.label, cell: ({ act }) => actLink(act) },
            { label: 'Faites', at: (one) => one.made },
            { label: 'Taux de réussite', at: (one) => one.landed / one.made, cell: (one) => rate(one.landed, one.made) },
            { label: 'Total', at: (one) => one.amount || null, cell: (one) => amountSaid(one.amount, one.unit) },
            { label: 'Le plus utilisée par', text: true, at: (one) => one.user?.lordship.name, cell: (one) => party(one.user?.lordship) },
            { label: 'Race', text: true, at: (one) => one.race?.name, cell: (one) => raceLink(one.race) },
          ],
          arsenal.filter(({ act }) => act.family === family),
          { sort: 1 },
        ),
      ),
    ),
    duels.length > 0 &&
      section(
        'Les duels de mages',
        table(
          [
            { label: 'Duel', text: true, at: (one) => one.name },
            { label: 'Camp', text: true, at: (one) => (one.side === 'offensive' ? 'Attaque' : 'Défense') },
            { label: 'Tirés', at: (one) => one.drawn },
            { label: 'Gagnés', at: (one) => one.won },
            { label: 'Effet moyen', at: (one) => one.average, cell: (one) => (one.unit === 'jours' ? `${fixed(one.average, 1)} jours` : `${fixed(one.average, 1)}%`) },
          ],
          duels,
          { all: true },
        ),
      ),
  ]
}

const action = async (key) => {
  const one = await load(`acts/${key}.json`)
  const users = (rows, first) =>
    table(
      [
        first,
        { label: 'Faites', at: (row) => row.made },
        { label: 'Réussies', at: (row) => rate(row.landed, row.made) && row.landed / row.made, cell: (row) => rate(row.landed, row.made) },
        ...(one.unit === null ? [] : [{ label: 'Total', at: (row) => row.amount, cell: (row) => amountSaid(row.amount, one.unit) }]),
      ],
      rows,
      { sort: 1 },
    )

  return {
    title: one.act.label,
    body: [
      h('p', { class: 'sous-titre' }, ACTS[one.act.family]),
      tiles([['Faites', num(one.made)], ['Réussies', rate(one.landed, one.made)], ...one.totals.filter(({ amount }) => amount > 0).map(({ unit, amount }) => ['Total', amountSaid(amount, unit)])]),
      one.users.length > 0 && section('Qui l’a le plus utilisée', users(one.users, { label: 'Seigneurie', text: true, at: (row) => row.lordship.name, cell: (row) => party(row.lordship) })),
      one.races.length > 0 && section('Par race', users(one.races, { label: 'Race', text: true, at: (row) => row.race.name, cell: (row) => raceLink(row.race) })),
      one.best.length > 0 &&
        section(
          'Les plus gros coups',
          table(
            [
              { label: 'Seigneurie', text: true, at: (row) => row.holder?.name, cell: (row) => party(row.holder) },
              { label: 'Contre', text: true, at: (row) => row.against?.name, cell: (row) => party(row.against) },
              { label: 'Jour', at: (row) => row.day, cell: (row) => dayName(row.day) },
              { label: 'Quantité', at: (row) => row.amount, cell: (row) => amountSaid(row.amount, one.unit) },
            ],
            one.best,
            { all: true },
          ),
        ),
      one.targets.length > 0 &&
        section(
          'Les plus visées',
          table(
            [
              { label: 'Seigneurie', text: true, at: (row) => row.target?.name, cell: (row) => party(row.target) },
              { label: 'Race', text: true, at: (row) => row.race?.name, cell: (row) => raceLink(row.race) },
              { label: 'Fois', at: (row) => row.made },
              { label: 'Réussies', at: (row) => row.landed },
            ],
            one.targets,
            { all: true },
          ),
        ),
    ],
  }
}

/** A science's share is a level; everything else's is a part of the whole. */
const shareSaid = (group, share) => (share === null || share === undefined ? '—' : group === 'science' ? fixed(share, 1) : pct(share))
const shareName = (group) => (group === 'science' ? 'Niveau moyen' : 'Part')

const choices = async () => {
  const all = await load('choices.json')

  return Object.keys(CHOICES).map((group, at) =>
    fold(
      CHOICES[group],
      at === 0,
      table(
        [
          { label: 'Choix', text: true, at: (one) => one.name, cell: (one) => link(`choix/${one.key}`, one.name) },
          { label: 'Seigneuries', at: (one) => one.lords },
          { label: 'Encore debout à la fin', at: (one) => one.standing },
          { label: shareName(group), at: (one) => one.share, cell: (one) => shareSaid(group, one.share) },
          { label: 'Race qui le choisit le plus', text: true, at: (one) => one.race?.name, cell: (one) => raceLink(one.race) },
        ],
        all.filter((one) => one.group === group),
        { sort: 1, all: true },
      ),
    ),
  )
}

const choice = async (key) => {
  const one = await load(`choices/${key}.json`)

  return {
    title: one.name,
    body: [
      h('p', { class: 'sous-titre' }, CHOICES[one.group]),
      tiles([
        ['Seigneuries', num(one.lords)],
        ['Encore debout à la fin', num(one.standing)],
        [shareName(one.group), shareSaid(one.group, one.share)],
      ]),
      one.races.length > 0 &&
        section(
          'Par race',
          table(
            [
              { label: 'Race', text: true, at: (row) => row.race.name, cell: (row) => raceLink(row.race) },
              { label: 'Seigneuries', at: (row) => row.lords },
              { label: 'Sur', at: (row) => row.among },
              { label: 'Attaques gagnées', at: (row) => row.won },
            ],
            one.races,
            { sort: 1, all: true },
          ),
        ),
      one.users.length > 0 &&
        section(
          'Les seigneuries qui en ont fait le plus',
          table(
            [
              { label: 'Seigneurie', text: true, at: (row) => row.lordship.name, cell: (row) => party(row.lordship) },
              { label: 'Race', text: true, at: (row) => row.race?.name, cell: (row) => raceLink(row.race) },
              { label: shareName(one.group), at: (row) => row.share, cell: (row) => shareSaid(one.group, row.share) },
              { label: 'Acres', at: (row) => row.acres },
            ],
            one.users,
          ),
        ),
    ],
  }
}

const advisers = async () => {
  const { found, advisers: all } = await load('advisers.json')

  return [
    note(`${count(found, 'conseiller découvert', 'conseillers découverts')}, ${count(all.length, 'engagé', 'engagés')}.`),
    table(
      [
        {
          label: 'Conseiller',
          text: true,
          at: (one) => one.name,
          cell: (one) => [
            one.name,
            one.profile && h('span', { class: 'precision' }, one.profile.perks.map((perk, at) => [at > 0 && ' · ', h('span', { class: perk.flaw ? 'defaut' : null }, `${perk.figure} ${perk.label}`)])),
          ],
        },
        { label: 'Rang', text: true, at: (one) => (one.profile ? (BANDS[one.profile.band] ?? one.profile.band) : null) },
        { label: 'Domaine', text: true, at: (one) => (one.profile ? (DOMAINS[one.profile.domain] ?? one.profile.domain) : null) },
        { label: 'Niveau', at: (one) => one.profile?.level },
        { label: 'Seigneurie', text: true, at: (one) => one.lord?.name, cell: (one) => party(one.lord) },
        { label: 'Jours de service', at: (one) => one.days },
      ],
      all,
      { sort: 5 },
    ),
  ]
}

/* ---- the way around ---- */

const ROOMS = {
  '': { label: 'Résumé', title: null, draw: summary },
  classements: { label: 'Classements', title: 'Les classements finaux', draw: boards },
  meneurs: { label: 'Meneurs', title: 'Les meneurs', draw: leaders },
  records: { label: 'Records', title: 'Les records', draw: records },
  seigneuries: { label: 'Seigneuries', title: 'Les seigneuries', draw: lordships, one: lordship },
  royaumes: { label: 'Royaumes', title: 'Les royaumes', draw: kingdoms, one: kingdom },
  guerres: { label: 'Guerres', title: 'Les guerres', draw: wars, one: war },
  races: { label: 'Races', title: 'Les races', draw: races, one: race },
  actions: { label: 'Attaques, sorts et vols', title: 'Les attaques, les sorts et les vols', draw: actions, one: action },
  choix: { label: 'Choix', title: 'Les choix des joueurs', draw: choices, one: choice },
  conseillers: { label: 'Conseillers', title: 'Les conseillers', draw: advisers },
  fichiers: { label: 'Fichiers', title: null, draw: async () => [] },
}

const ERA_TITLE = document.title
const SAFE = /^[\w:-]+$/
let turn = 0

const show = async (moved) => {
  const [room = '', page] = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent)
  const here = ROOMS[room]
  const mine = (turn += 1)

  for (const item of nav.children) {
    if (item.dataset.room === room) item.setAttribute('aria-current', 'page')
    else item.removeAttribute('aria-current')
  }
  nav.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })

  files.hidden = room !== 'fichiers'
  root.setAttribute('aria-busy', 'true')

  let title = here?.title ?? null
  let body

  try {
    if (here === undefined || (page !== undefined && (here.one === undefined || !SAFE.test(page)))) throw new Error('no such page')

    if (page === undefined) {
      body = await here.draw()
    } else {
      const drawn = await here.one(page)

      title = drawn.title
      body = [h('p', { class: 'retour' }, link(room, `← ${here.title}`)), h('h2', { class: 'nom' }, drawn.title), ...drawn.body]
    }
  } catch (error) {
    console.error(error)
    title = null
    body = [note('Cette page n’a pas pu s’ouvrir. ', link('', 'Retour au résumé'))]
  }

  if (mine !== turn) return

  root.replaceChildren(...[page === undefined && title !== null && h('h2', { class: 'nom' }, title), body].flat(Infinity).filter(Boolean))
  root.removeAttribute('aria-busy')
  document.title = title === null ? ERA_TITLE : `${title} — ${ERA_TITLE}`

  if (moved) {
    scrollTo(0, Math.min(scrollY, nav.offsetTop))
    root.focus({ preventScroll: true })
  }
}

const start = async () => {
  nav.replaceChildren(...Object.entries(ROOMS).map(([room, { label }]) => h('a', { href: `#/${room}`, 'data-room': room }, label)))
  nav.hidden = false

  const [words, overview, arsenal] = await Promise.all([load('dictionary.json'), load('overview.json'), load('arsenal.json')])

  dictionary = words
  dates = overview.dates
  known.acts = new Set(arsenal.map(({ key }) => key))
  known.lordships = new Set(overview.lordships.map(({ id }) => id))
  known.kingdoms = new Set(overview.kingdoms)

  addEventListener('hashchange', () => show(true))
  await show(false)
}

start().catch((error) => {
  console.error(error)
  root.replaceChildren(note('Les statistiques n’ont pas pu s’ouvrir. Les fichiers sont plus bas.'))
  files.hidden = false
})
