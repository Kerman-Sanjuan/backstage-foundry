/**
 * THE TALK. This is the only file you edit to make a new presentation.
 *
 * One chapter is one section of the talk, one slide is one stop on the stage.
 * Every string is bilingual: `bi('English', 'Español')`.
 *
 * Rules that the checks enforce (scripts/check-talk.mjs):
 * - `id` is unique and short: it is the URL hash (`#/chapter/slide/stop`) and the debug label.
 * - Every string has both languages and neither uses an en dash or an em dash.
 * - `note` is the speaker's page in the presenter window (P). One bullet per line.
 *
 * Facts on a slide must be true and checked before you present. Do not use a
 * number you have not seen in a real terminal.
 */
import { bi, type Bi } from './text.ts'

export type LayoutId =
  | 'cover'
  | 'section'
  | 'points'
  | 'statement'
  | 'stats'
  | 'quote'
  | 'code'
  | 'split'
  | 'steps'
  | 'closing'
  | 'diagram'
  | 'screenshot'
  | 'story'
  | 'demo'
  | 'about'
  | 'journey'
  | 'agenda'
  | 'event'
  | 'parable'
  | 'pilot'

interface SlideBase {
  /** Unique, short. It shows in the URL hash, so keep it readable. */
  id: string
  /** Speaker notes for the presenter window. One bullet per line. */
  note?: Bi
  /** Length on the global timeline, in units. Default 1. */
  duration?: number
}

export interface Point {
  title?: Bi
  text: Bi
  /** A glyph from src/show/icons.ts or a file in public/icons/. Shown big on the card. */
  icon?: string
}

export interface Stat {
  value: string
  label: Bi
}

/** A team in the adoption story. The tag is the mess it brought: a key, a quota, a prompt. */
export interface ParableCard {
  label: Bi
  tag: Bi
}

export interface Column {
  title: Bi
  items: Bi[]
}

export interface Step {
  label: Bi
  text?: Bi
}

export interface Link {
  label: Bi
  value: string
}

export type Slide =
  | (SlideBase & {
      layout: 'cover'
      kicker: Bi
      title: Bi
      lead?: Bi
      terminal?: { title: Bi; lines: string[] }
      byline?: Bi
      role?: Bi
      venue?: Bi
    })
  | (SlideBase & { layout: 'section'; number: string; title: Bi; lead?: Bi; icon?: string })
  | (SlideBase & { layout: 'points'; kicker?: Bi; title: Bi; lead?: Bi; items: Point[] })
  | (SlideBase & { layout: 'statement'; text: Bi; attribution?: Bi })
  | (SlideBase & { layout: 'stats'; title: Bi; lead?: Bi; stats: Stat[] })
  | (SlideBase & { layout: 'quote'; text: Bi; author: Bi; role?: Bi })
  | (SlideBase & { layout: 'code'; title: Bi; lead?: Bi; code: { title: Bi; lines: string[]; highlight?: number[] } })
  | (SlideBase & { layout: 'split'; title: Bi; lead?: Bi; left: Column; right: Column; caption?: Bi })
  | (SlideBase & { layout: 'steps'; title: Bi; lead?: Bi; steps: Step[] })
  | (SlideBase & { layout: 'closing'; title: Bi; lead?: Bi; links: Link[]; byline?: Bi; role?: Bi })
  | (SlideBase & { layout: 'diagram'; title: Bi; lead?: Bi; nodes: DiagramNode[]; edges?: DiagramEdge[]; caption?: Bi })
  | (SlideBase & { layout: 'screenshot'; title: Bi; lead?: Bi; image: string; url: string; callouts: Callout[] })
  | (SlideBase & { layout: 'story'; title: Bi; lead?: Bi; lanes: Lane[] })
  | (SlideBase & { layout: 'about'; name: string; role: Bi; photo: string; bio: Bi; facts?: Fact[]; tags: string[]; links: Link[] })
  | (SlideBase & { layout: 'journey'; title: Bi; lead?: Bi; trips: Trip[] })
  | (SlideBase & { layout: 'agenda'; title: Bi; lead?: Bi; items: AgendaItem[] })
  | (SlideBase & { layout: 'event'; title: Bi; date: Bi; name: string; photo: string; zones: Zone[]; site: string })
  | (SlideBase & { layout: 'parable'; kicker: Bi; title: Bi; lead?: Bi; cards: ParableCard[]; final: Bi; caption?: Bi })
  | (SlideBase & {
      layout: 'pilot'
      kicker: Bi
      title: Bi
      lead?: Bi
      app: { name: Bi; team: Bi }
      steps: Bi[]
      queue: Bi[]
      ask: Bi
      count: { value: string; unit: Bi; note: Bi }
      final: Bi
      caption?: Bi
    })
  | (SlideBase & { layout: 'demo'; title: Bi; lead?: Bi; stops: DemoStop[]; fallback?: Bi })

export type DiagramTone = 'plain' | 'clay' | 'sage' | 'sky' | 'ghost' | 'zone'

/** The diagram canvas is 160 by 60 units. Boxes are placed by hand: x, y, w, h. */
export interface DiagramNode {
  id: string
  x: number
  y: number
  w: number
  h: number
  label: Bi
  sub?: Bi
  tone?: DiagramTone
  /** Border colour of a zone. */
  accent?: 'clay' | 'sage' | 'sky'
  /** A glyph from src/show/icons.ts, or the name of a file in public/icons/. */
  icon?: string
}

export type Side = 'l' | 'r' | 't' | 'b'

export interface DiagramEdge {
  from: string
  to: string
  /** Force the side the line leaves and enters. Without them the route is chosen by position. */
  fromSide?: Side
  toSide?: Side
  label?: Bi
  tone?: 'clay' | 'sage' | 'sky'
  dashed?: boolean
}

/** A numbered marker on a screenshot. x and y are percentages of the image. */
export interface Callout {
  x: number
  y: number
  title: Bi
  text: Bi
}

export interface LaneStep {
  label: Bi
  /** A step where somebody waits: drawn dashed and dim. */
  wait?: boolean
}

export interface Lane {
  name: Bi
  /** `slow` is the lane without the platform, `fast` the one with it. */
  pace: 'slow' | 'fast'
  steps: LaneStep[]
  result: Bi
}

export interface DemoStop {
  /** Where the speaker looks: Backstage, Azure, Terminal, GitHub. Not translated. */
  where: string
  text: Bi
}

export interface Fact {
  label: Bi
  text: Bi
}

export interface Station {
  /** What stands at this stop: a hand-drawn prop (ticket, hourglass, key, lock, coin, check) or an icon name. */
  prop: string
  label: Bi
  /** The traveller waits here: the prop keeps turning. */
  wait?: boolean
}

export interface Trip {
  name: Bi
  pace: 'slow' | 'fast'
  stations: Station[]
}

export interface AgendaItem {
  title: Bi
  text: Bi
  /** A section with a live demo. */
  live?: boolean
}

export interface Zone {
  /** A file in public/brand/: flag-<code>.svg. */
  flag: string
  time: string
}

export interface Chapter {
  id: string
  title: Bi
  slides: Slide[]
}

export interface Talk {
  /** Shown in the top left of every slide. */
  short: Bi
  chapters: Chapter[]
}

/** The title of a slide for the debug panel and the aria label. */
export function titleOf(slide: Slide): string {
  return 'title' in slide ? slide.title.en : slide.id
}

export const talk: Talk = {
  short: bi('Foundry + Backstage', 'Foundry + Backstage'),
  chapters: [
    {
      id: 'intro',
      title: bi('Intro', 'Intro'),
      slides: [
        {
          id: 'cover',
          layout: 'event',
          title: bi(
            'Azure AI Foundry + Backstage: AI for every project, scalable and governed',
            'Azure AI Foundry + Backstage: IA para cada proyecto, escalable y gobernada',
          ),
          date: bi('Fri, 4 Dec 2026 · 17:00', 'vie., 04/12/2026 · 17:00'),
          name: 'Kerman Sanjuan',
          photo: 'kerman.jpeg',
          zones: [
            { flag: 'es', time: '17:00 - 21:00 CET' },
            { flag: 'mx', time: '10:00 - 14:00 CST' },
            { flag: 'pe', time: '11:00 - 15:00 PET' },
            { flag: 'ar', time: '13:00 - 17:00 ART' },
            { flag: 'cl', time: '13:00 - 17:00 CLST' },
          ],
          site: 'www.azurecloudlab.net',
          note: bi(
            'Who I am in ten seconds. Thank the organisers: Azure Cloud Lab and Sevilla DotNet.\nThere are few slides today: three demos in Azure and one repository.\nThe talk is at 17:00 on 4 December. The time zone strip is the window of the whole event day, as on the event banner: check the local time of your session before you say it aloud.\nYour session: 10:00 in Mexico City, 11:00 in Lima, 13:00 in Buenos Aires and Santiago.',
            'Quién soy en diez segundos. Da las gracias a la organización: Azure Cloud Lab y Sevilla DotNet.\nHoy hay pocas diapositivas: tres demos en Azure y un repositorio.\nLa charla es el 4 de diciembre a las 17:00. La franja de husos horarios es la ventana de todo el día del evento, como en el banner: comprueba la hora local de tu sesión antes de decirla en voz alta.\nTu sesión: 10:00 en Ciudad de México, 11:00 en Lima, 13:00 en Buenos Aires y Santiago.',
          ),
        },
        {
          id: 'about',
          layout: 'about',
          name: 'Kerman Sanjuan',
          role: bi('Cloud engineer and architect, Plain Concepts, Bilbao', 'Cloud engineer y arquitecto, Plain Concepts, Bilbao'),
          photo: 'kerman.jpeg',
          bio: bi(
            'Platforms, automation, and the agents that will end up operating them.',
            'Plataformas, automatización y los agentes que acabarán operándolas.',
          ),
          tags: ['Azure', 'Terraform', 'Platform', 'DevOps', 'AI agents'],
          links: [
            { label: bi('Web', 'Web'), value: 'k3rman.com' },
            { label: bi('GitHub', 'GitHub'), value: 'github.com/Kerman-Sanjuan' },
            { label: bi('LinkedIn', 'LinkedIn'), value: 'linkedin.com/in/kerman-sanjuan' },
          ],
          note: bi(
            'Ten seconds, not a CV. The content comes from k3rman.com/about: check it still says the same before presenting.\nThe one sentence that matters: I design platforms, and I am the one who has to live with them six months later.\nThen move on: today there are three demos.',
            'Diez segundos, no un currículum. El contenido sale de k3rman.com/about: comprueba que sigue igual antes de presentar.\nLa frase que importa: diseño plataformas y soy quien tiene que convivir con ellas seis meses después.\nSigue: hoy hay tres demos.',
          ),
        },
        {
          id: 'pilot',
          layout: 'pilot',
          kicker: bi('The pilot', 'El piloto'),
          title: bi('First, one app', 'Primero, una app'),
          lead: bi(
            'An app that summarizes meetings and extracts decisions. One team, one afternoon.',
            'Una app que resume reuniones y saca decisiones. Un equipo, una tarde.',
          ),
          app: {
            name: bi('Meetings', 'Reuniones'),
            team: bi('Summary + decisions', 'Resumen + decisiones'),
          },
          steps: [
            bi('repo', 'repo'),
            bi('project', 'proyecto'),
            bi('key', 'clave'),
            bi('prompt', 'prompt'),
            bi('gate', 'gate'),
          ],
          queue: [
            bi('Sales', 'Ventas'),
            bi('HR', 'RRHH'),
            bi('Legal', 'Legal'),
            bi('Finance', 'Finanzas'),
            bi('Ops', 'Ops'),
          ],
          ask: bi('what about us?', '¿y nosotros?'),
          count: { value: '01', unit: bi('app', 'app'), note: bi('1 key · 1 owner', '1 clave · 1 dueño') },
          final: bi(
            'It worked. Then everyone wanted the same.',
            'Funcionó. Y entonces todos quisieron lo mismo.',
          ),
          caption: bi(
            'The first app was not the problem. The second one was.',
            'La primera app no fue el problema. El problema fue la segunda.',
          ),
          note: bi(
            'The pilot, in ninety seconds. One team, one app, one afternoon. The path is clean because there is only one: repo, project, key, prompt, gate. The app card and the five steps are the whole argument.\nIt worked. That is important: the platform is not the problem in this slide. The problem starts when the queue arrives.\nThe queue is the rest of the company asking for the same. Do not name them all: let the five chips stand for the twenty that follow.\nThe line to land: the first app was not the problem; the second one was. Then move to the adoption slide.',
            'El piloto, en noventa segundos. Un equipo, una app, una tarde. El camino está limpio porque solo hay uno: repo, proyecto, clave, prompt, gate. La tarjeta de la app y los cinco pasos son todo el argumento.\nFuncionó. Eso es importante: en esta diapositiva la plataforma no es el problema. El problema empieza cuando llega la cola.\nLa cola es el resto de la empresa pidiendo lo mismo. No los nombres todos: que los cinco chips representen los veinte que vienen detrás.\nLa frase que hay que dejar: la primera app no fue el problema; la segunda sí. Luego pasa a la diapositiva de adopción.',
          ),
        },
        {
          id: 'adoption',
          layout: 'parable',
          kicker: bi('A company like yours', 'Una empresa cualquiera'),
          title: bi('This is how it starts', 'Así empieza'),
          lead: bi(
            'Not with a strategy. With one team solving something in an afternoon.',
            'No con una estrategia. Con un equipo que resuelve algo en una tarde.',
          ),
          cards: [
            { label: bi('Meetings', 'Reuniones'), tag: bi('1 key', '1 clave') },
            { label: bi('Sales', 'Ventas'), tag: bi('own key', 'clave propia') },
            { label: bi('HR', 'RRHH'), tag: bi('20k quota', 'cuota 20k') },
            { label: bi('Legal', 'Legal'), tag: bi('prompt v1', 'prompt v1') },
            { label: bi('Finance', 'Finanzas'), tag: bi('no owner', 'sin dueño') },
            { label: bi('Ops', 'Operaciones'), tag: bi('own key', 'clave propia') },
            { label: bi('Marketing', 'Marketing'), tag: bi('prompt v3', 'prompt v3') },
            { label: bi('Procurement', 'Compras'), tag: bi('80k quota', 'cuota 80k') },
            { label: bi('Engineering', 'Ingeniería'), tag: bi('unreviewed', 'sin revisar') },
            { label: bi('Service desk', 'Atención'), tag: bi('own key', 'clave propia') },
          ],
          final: bi(
            'AI reached ten teams. Governance reached none.',
            'La IA llegó a diez equipos. El gobierno, a ninguno.',
          ),
          caption: bi(
            'Nobody decided it would become unmanageable. It just happened.',
            'Nadie decidió que fuera inmanejable. Pasó.',
          ),
          note: bi(
            'This is the story before the architecture. One team puts AI in an app in an afternoon. Then sales copies it, then HR, then legal. Each one brings its own key, its own quota, its own prompt.\nThe animation counts the apps: one, four, ten. The number is not a measurement, it is the story. Do not apologise for it.\nThe point is the last line: nobody decided it would become unmanageable. It happened one team at a time.\nKeep it under ninety seconds, then go to the problem slide.',
            'Esta es la historia antes de la arquitectura. Un equipo mete IA en una app en una tarde. Luego Ventas lo copia, luego RRHH, luego Legal. Cada uno trae su clave, su cuota, su prompt.\nLa animación cuenta las apps: una, cuatro, diez. El número no es una medición, es la historia. No te disculpes por él.\nEl punto es la última frase: nadie decidió que fuera inmanejable. Pasó, equipo a equipo.\nNoventa segundos como máximo y pasa a la diapositiva del problema.',
          ),
        },
        {
          id: 'example',
          layout: 'split',
          title: bi('The problem: an example is not a platform', 'El problema: un ejemplo no es una plataforma'),
          lead: bi(
            'Getting a model into one demo is easy. Making AI available to every project, at scale and under control, is the problem this hour answers.',
            'Meter un modelo en una demo es fácil. Poner la IA al alcance de cada proyecto, de forma escalable y gobernada, es el problema que responde esta hora.',
          ),
          left: {
            title: bi('What the other sessions show', 'Lo que muestran las otras sesiones'),
            items: [
              bi('A gateway that counts tokens per caller', 'Un gateway que cuenta tokens por llamante'),
              bi('An agent that calls a model', 'Un agente que llama a un modelo'),
              bi('A demo that works in one subscription', 'Una demo que funciona en una suscripción'),
            ],
          },
          right: {
            title: bi('What thirty teams need', 'Lo que necesitan treinta equipos'),
            items: [
              bi('Someone who answers for it', 'Alguien que responda por ello'),
              bi('A counter per team, before the invoice', 'Un contador por equipo, antes de la factura'),
              bi('Something that stops the bad copy', 'Algo que frene la copia mala'),
            ],
          },
          caption: bi(
            'The difference between a demo and a platform is what happens the second time.',
            'La diferencia entre una demo y una plataforma es lo que pasa la segunda vez.',
          ),
          note: bi(
            'Name the other sessions and be generous: From API Platform to AI Gateway, and the one on Entra Agent ID.\nThis slide is what buys the hour: I am not going to repeat their deep dive, I am going to industrialise what they showed.\nThe thesis, out loud: this hour is about making AI capabilities available to every project, at scale and under governance.\nThe line: an example scales by copy and paste, and copy and paste is how you end up with ten versions of the same rule.',
            'Nombra las otras sesiones y sé generoso: From API Platform to AI Gateway, y la de Entra Agent ID.\nEsta diapositiva es lo que compra la hora: no voy a repetir su deep dive, voy a industrializar lo que enseñaron.\nLa tesis, en voz alta: esta hora va de disponibilizar capacidades de IA para cada proyecto, de forma escalable y gobernada.\nLa frase: un ejemplo escala a base de copiar y pegar, y copiar y pegar es como acabas con diez versiones de la misma regla.',
          ),
        },
        {
          id: 'thesis',
          layout: 'statement',
          text: bi(
            'The goal is not a model in a demo. It is every project with AI, without every project inventing its own rules.',
            'El objetivo no es un modelo en una demo. Es que cada proyecto tenga IA, sin que cada proyecto invente sus propias reglas.',
          ),
          attribution: bi('The thesis of this hour', 'La tesis de esta hora'),
          note: bi(
            'The problem in one sentence: scale without governance is thirty copies of the same rule; governance without scale is a ticket queue.\nThe rest of the hour is the mechanism: a form, a gateway and a gate.\nDo not explain it yet: the next slide is the agenda.',
            'El problema en una frase: escala sin gobierno son treinta copias de la misma regla; gobierno sin escala es una cola de tickets.\nEl resto de la hora es el mecanismo: un formulario, un gateway y un gate.\nNo lo expliques todavía: la siguiente diapositiva es la agenda.',
          ),
        },
        {
          id: 'agenda',
          layout: 'agenda',
          title: bi('What we will see', 'Lo que vamos a ver'),
          lead: bi(
            'How to make AI capabilities available to projects at scale and under governance.',
            'Cómo disponibilizar capacidades de IA para los proyectos, de forma escalable y gobernada.',
          ),
          items: [
            { title: bi('The problem', 'El problema'), text: bi('A team asks for AI, with and without a platform.', 'Un equipo pide IA, con y sin plataforma.') },
            { title: bi('The map', 'El mapa'), text: bi('Three pieces, two flows, one form.', 'Tres piezas, dos flujos, un formulario.') },
            { title: bi('Backstage', 'Backstage'), text: bi('Where the team asks, and the catalog remembers.', 'Donde el equipo pide, y el catálogo recuerda.'), live: true },
            { title: bi('AI Gateway', 'AI Gateway'), text: bi('It has its own session. Here: who pays, and how much.', 'Tiene su propia sesión. Aquí: quién paga y cuánto.'), live: true },
            { title: bi('Foundry', 'Foundry'), text: bi('The resource governs, the projects develop.', 'El recurso gobierna, los proyectos desarrollan.') },
            { title: bi('Demos', 'Demos'), text: bi('Enabling an existing API, its counter and the gate.', 'Habilitar una API existente, su contador y el gate.'), live: true },
            { title: bi('With ten teams', 'Con diez equipos'), text: bi('Lineage, updates and limits.', 'Linaje, actualizaciones y límites.') },
          ],
          note: bi(
            'Thirty seconds. Say which three parts are live, because that is the promise of the hour: three demos, no slides in between.\nTell them the deck is public and the repository too.\nAnd say out loud that the gateway has its own session: it sets the expectation that you will not repeat it.',
            'Treinta segundos. Di cuáles de las siete partes son en vivo, porque esa es la promesa de la hora: tres demos, sin diapositivas en medio.\nDi que la presentación es pública, y el repositorio también.\nY di en voz alta que el gateway tiene su propia sesión: eso fija la expectativa de que no lo vas a repetir.',
          ),
        },
      ],
    },
    {
      id: 'story',
      title: bi('The story', 'La historia'),
      slides: [
        {
          id: 'story-section',
          layout: 'section',
          number: '01',
          title: bi('The problem', 'El problema'),
          lead: bi('A team asks for AI. What has to happen?', 'Un equipo pide IA. ¿Qué tiene que pasar?'),
          note: bi('Section one. Ask the question and let the room answer.', 'Sección uno. Haz la pregunta y deja que la sala responda.'),
        },
        {
          id: 'open-question',
          layout: 'statement',
          text: bi(
            'A new team wants to use AI tomorrow. What has to happen for them to be able to?',
            'Un equipo nuevo quiere usar IA mañana. ¿Qué tiene que pasar para que pueda?',
          ),
          attribution: bi('The question for today', 'La pregunta de hoy'),
          note: bi(
            'Ask it and wait. Let someone in the room answer: they will say ticket, key, quota, network.\nThat is the problem. The next slide walks it.',
            'Pregúntalo y espera. Deja que alguien de la sala responda: dirán ticket, clave, cuota, red.\nEse es el problema. La siguiente diapositiva lo recorre.',
          ),
        },
        {
          id: 'errand',
          layout: 'journey',
          title: bi('The same errand, two ways', 'El mismo recado, dos caminos'),
          lead: bi('A team asks for AI. First without a platform, then with one.', 'Un equipo pide IA. Primero sin plataforma, luego con ella.'),
          trips: [
            {
              name: bi('Without a platform', 'Sin plataforma'),
              pace: 'slow',
              stations: [
                { prop: 'ticket', label: bi('Open a\nticket', 'Abrir un\nticket') },
                { prop: 'hourglass', label: bi('Wait for\nthe resource', 'Esperar el\nrecurso'), wait: true },
                { prop: 'hourglass', label: bi('Wait for\nthe quota', 'Esperar la\ncuota'), wait: true },
                { prop: 'key', label: bi('Key by\nchat', 'Clave por\nchat') },
                { prop: 'lock', label: bi('Open the\nnetwork', 'Abrir la\nred') },
                { prop: 'coin', label: bi('Who is\nspending?', '¿Quién\ngasta?') },
              ],
            },
            {
              name: bi('With self-service', 'Con autoservicio'),
              pace: 'fast',
              stations: [
                { prop: 'backstage', label: bi('Form', 'Formulario') },
                { prop: 'github', label: bi('Repo', 'Repo') },
                { prop: 'ai-gateway', label: bi('Gateway', 'Gateway') },
                { prop: 'ai-foundry', label: bi('Project', 'Proyecto') },
                { prop: 'check', label: bi('Ready', 'Listo') },
              ],
            },
          ],
          note: bi(
            'The same person walks the same errand twice. The top walk is long and has waiting rooms (the hourglasses turn); the bottom one is short.\nDo not say days or hours: nothing was measured. The length of the walk is the argument.\nCheck the stops of the top walk against your own experience: they are a typical process, not a measured one.',
            'La misma persona hace el mismo recado dos veces. El camino de arriba es largo y tiene salas de espera (los relojes de arena giran); el de abajo es corto.\nNo digas días ni horas: no se ha medido nada. La longitud del camino es el argumento.\nContrasta las paradas del camino de arriba con tu experiencia: son un proceso típico, no medido.',
          ),
        },
        {
          id: 'before-after',
          layout: 'story',
          title: bi('The same project asks for AI', 'El mismo proyecto pide IA'),
          lead: bi('Without self-service, and with it.', 'Sin autoservicio, y con él.'),
          lanes: [
            {
              name: bi('Before\nwithout platform', 'Antes\nsin plataforma'),
              pace: 'slow',
              steps: [
                { label: bi('Open a\nticket', 'Abrir un\nticket') },
                { label: bi('Wait for the Foundry resource', 'Esperar el recurso Foundry'), wait: true },
                { label: bi('Wait for the model quota', 'Esperar la cuota del modelo'), wait: true },
                { label: bi('Key sent by chat', 'Clave enviada por chat') },
                { label: bi('Network opened by hand', 'Red abierta a mano') },
                { label: bi('Nobody knows who spends', 'Nadie sabe quién gasta'), wait: true },
              ],
              result: bi('Works, with no owner', 'Funciona, sin dueño'),
            },
            {
              name: bi('Now\nself-service', 'Ahora\nautoservicio'),
              pace: 'fast',
              steps: [
                { label: bi('Fill in the form', 'Rellenar el formulario') },
                { label: bi('Repo, project and gateway', 'Repo, proyecto y gateway') },
                { label: bi('Gate on every PR', 'Gate en cada PR') },
              ],
              result: bi('Running, with owner and counter', 'En marcha, con dueño y contador'),
            },
          ],
          note: bi(
            'The animation runs both lanes at once. The slow lane is the one with waits (dashed boxes); the fast lane finishes early.\nDo not say days or hours: nothing was measured. The length of the lane is the argument.\nCheck the steps of the top lane against your own experience before presenting: they are a typical process, not a measured one.',
            'La animación recorre los dos carriles a la vez. El lento es el de las esperas (cajas punteadas); el rápido termina antes.\nNo digas días ni horas: no se ha medido nada. La longitud del carril es el argumento.\nContrasta los pasos del carril de arriba con tu experiencia antes de presentar: son un proceso típico, no medido.',
          ),
        },
        {
          id: 'three-pieces',
          layout: 'points',
          title: bi('Backstage is your code', 'Backstage es código tuyo'),
          lead: bi(
            'The gateway and Foundry are services you configure. Backstage is the template, the catalog and the actions: code your team maintains.',
            'El gateway y Foundry son servicios que configuras. Backstage es la plantilla, el catálogo y las acciones: código que mantiene tu equipo.',
          ),
          items: [
            {
              title: bi('Backstage asks', 'Backstage pide'),
              icon: 'backstage',
              text: bi(
                'The form, the catalog and who answers for what. Code you maintain.',
                'El formulario, el catálogo y quién responde por qué. Código que mantiene tu equipo.',
              ),
            },
            {
              title: bi('The gateway measures', 'El gateway mide'),
              icon: 'ai-gateway',
              text: bi('A managed service you configure, not software you operate.', 'Un servicio gestionado que configuras, no software que operas.'),
            },
            {
              title: bi('Foundry runs', 'Foundry ejecuta'),
              icon: 'ai-foundry',
              text: bi('Models, projects, traces and evaluations, with governance built in.', 'Modelos, proyectos, trazas y evaluaciones, con gobierno de serie.'),
            },
          ],
          note: bi(
            'The gateway and Foundry are products you configure. Backstage is code you maintain: the template, the catalog and the actions. That is where your rules are, and it changes when the rules change.\nBackstage is CNCF Incubating, not graduated: someone in the room knows.\nThe repository is the fourth piece: it says what is allowed. That one is also yours.',
            'El gateway y Foundry son productos que configuras. Backstage es código que mantienes: la plantilla, el catálogo y las acciones. Ahí están tus reglas, y cambia cuando cambian las reglas.\nBackstage es CNCF Incubating, no graduado: alguien en la sala lo sabe.\nEl repositorio es la cuarta pieza: dice lo que está permitido. Esa también es tuya.',
          ),
        },
      ],
    },
    {
      id: 'map',
      title: bi('The map', 'El mapa'),
      slides: [
        {
          id: 'map-section',
          layout: 'section',
          number: '02',
          title: bi('The map', 'El mapa'),
          lead: bi('Three pieces and two flows.', 'Tres piezas y dos flujos.'),
          note: bi('Section two. The map first, then each piece.', 'Sección dos. Primero el mapa, luego cada pieza.'),
        },
        {
          id: 'architecture',
          layout: 'diagram',
          title: bi('The gateway is in the middle', 'El gateway está en el centro'),
          lead: bi('Orange happens once, when the team is created. Blue happens on every request.', 'Naranja pasa una vez, al crear el equipo. Azul pasa en cada petición.'),
          nodes: [
            { id: 'dev', icon: 'user', x: 4, y: 2, w: 28, h: 13, label: bi('Developer', 'Developer'), sub: bi('a team', 'un equipo') },
            { id: 'bs', icon: 'backstage', x: 58, y: 2, w: 44, h: 13, label: bi('Backstage', 'Backstage'), sub: bi('asks and registers', 'pide y registra'), tone: 'clay' },
            { id: 'repo', icon: 'github', x: 4, y: 27, w: 38, h: 14, label: bi('Repo', 'Repo'), sub: bi('required check', 'check requerido') },
            { id: 'gw', icon: 'ai-gateway', x: 60, y: 27, w: 40, h: 14, label: bi('AI Gateway', 'AI Gateway'), sub: bi('counts tokens', 'cuenta tokens'), tone: 'sky' },
            { id: 'fp', icon: 'ai-foundry', x: 118, y: 27, w: 40, h: 14, label: bi('Foundry', 'Foundry'), sub: bi('project + model', 'proyecto + modelo'), tone: 'sage' },
            { id: 'app', icon: 'app', x: 4, y: 47, w: 38, h: 11, label: bi('Team app', 'App del equipo') },
          ],
          edges: [
            { from: 'dev', to: 'bs', label: bi('fields', 'campos') },
            { from: 'bs', to: 'repo', fromSide: 'b', toSide: 't', tone: 'clay' },
            { from: 'bs', to: 'gw', fromSide: 'b', toSide: 't', tone: 'clay' },
            { from: 'bs', to: 'fp', fromSide: 'b', toSide: 't', tone: 'clay' },
            { from: 'app', to: 'gw', fromSide: 'r', toSide: 'b', label: bi('token', 'token'), tone: 'sky' },
            { from: 'gw', to: 'fp', label: bi('MI', 'MI'), tone: 'sky' },
          ],
          caption: bi(
            'Provisioning scales; execution is governed. Foundry never sees the developer.',
            'El aprovisionamiento escala; la ejecución se gobierna. Foundry nunca ve al desarrollador.',
          ),
          note: bi(
            'Two flows.\nProvisioning, orange: Backstage creates the repo, the team\'s key in the gateway and the Foundry project. It happens once.\nExecution, blue: the app calls the gateway with its token; the gateway reaches Foundry with its managed identity (MI).\nThe gateway is the only piece that sees the caller on every request. That is why it sits in the middle.',
            'Dos flujos.\nAprovisionamiento, naranja: Backstage crea el repo, la clave del equipo en el gateway y el proyecto de Foundry. Pasa una vez.\nEjecución, azul: la app llama al gateway con su token; el gateway llega a Foundry con su identidad gestionada (MI).\nEl gateway es la única pieza que ve al llamante en cada petición. Por eso está en el centro.',
          ),
        },
        {
          id: 'provisioning',
          layout: 'diagram',
          title: bi('One form provisions five things', 'Un formulario aprovisiona cinco cosas'),
          lead: bi('The steps of the template, in order.', 'Los pasos de la plantilla, en orden.'),
          nodes: [
            { id: 'n1', icon: 'template', x: 1, y: 2, w: 27, h: 29, label: bi('Skeleton', 'Esqueleto'), sub: bi('fetch:\ntemplate', 'fetch:\ntemplate'), tone: 'clay' },
            { id: 'n2', icon: 'foundry-project', x: 33.5, y: 3, w: 27, h: 28, label: bi('Foundry\nproject', 'Proyecto\nFoundry'), sub: bi('foundry:\nensure-project', 'foundry:\nensure-project'), tone: 'sage' },
            { id: 'n3', icon: 'ai-gateway', x: 66, y: 3, w: 27, h: 28, label: bi('Gateway', 'Gateway'), sub: bi('aigateway:\nensure-key', 'aigateway:\nensure-key'), tone: 'sky' },
            { id: 'n4', icon: 'github', x: 98.5, y: 3, w: 27, h: 28, label: bi('Repo', 'Repo'), sub: bi('publish:\ngithub', 'publish:\ngithub'), tone: 'clay' },
            { id: 'n5', icon: 'backstage', x: 131, y: 3, w: 27, h: 28, label: bi('Catalog', 'Catálogo'), sub: bi('catalog:\nregister', 'catalog:\nregister'), tone: 'clay' },
            { id: 'r1', x: 1, y: 41, w: 27, h: 16, label: bi('agent\nevals\ninfra', 'agent\nevals\ninfra') },
            { id: 'r2', x: 33.5, y: 41, w: 27, h: 16, label: bi('project +\ndeployment', 'proyecto +\ndespliegue') },
            { id: 'r3', x: 66, y: 41, w: 27, h: 16, label: bi('one counter\nper team', 'un contador\npor equipo'), tone: 'sky' },
            { id: 'r4', x: 98.5, y: 41, w: 27, h: 16, label: bi('protected\nbranch + check', 'rama protegida\n+ check') },
            { id: 'r5', x: 131, y: 41, w: 27, h: 16, label: bi('owner and\ndependencies', 'dueño y\ndependencias') },
          ],
          edges: [
            { from: 'n1', to: 'n2' },
            { from: 'n2', to: 'n3' },
            { from: 'n3', to: 'n4' },
            { from: 'n4', to: 'n5' },
            { from: 'n1', to: 'r1', tone: 'clay' },
            { from: 'n2', to: 'r2', tone: 'sage' },
            { from: 'n3', to: 'r3', tone: 'sky' },
            { from: 'n4', to: 'r4', tone: 'clay' },
            { from: 'n5', to: 'r5', tone: 'clay' },
          ],
          caption: bi('Each step fails closed: if one fails, no repository is created.', 'Cada paso falla cerrado: si uno falla, no se crea el repositorio.'),
          note: bi(
            'These are the five steps of platform/backstage/template/template.yaml. The third one, aigateway:ensure-key, is new: it gives the team its own counter in the gateway, one key per team.\nRun against a real gateway: it creates the key, it is idempotent, and the key arrives with an expiry date. 102 lines.\nFoundry action: 116 lines. Fails closed: a repository without a project is a repo whose infra cannot deploy.',
            'Son los cinco pasos de platform/backstage/template/template.yaml. El tercero, aigateway:ensure-key, es nuevo: da al equipo su propio contador en el gateway, una clave por equipo.\nProbada contra un gateway real: crea la clave, es idempotente y la clave llega con fecha de caducidad. Son 102 líneas.\nAcción de Foundry: 116 líneas. Falla cerrado: un repo sin proyecto es un repo cuya infra no puede desplegarse.',
          ),
        },
      ],
    },
    {
      id: 'backstage',
      title: bi('Backstage', 'Backstage'),
      slides: [
        {
          id: 'backstage-section',
          layout: 'section',
          number: '03',
          title: bi('Backstage', 'Backstage'),
          lead: bi('Where the team asks, and where we remember who owns what.', 'Donde el equipo pide, y donde recordamos quién es dueño de qué.'),
          icon: 'backstage',
          note: bi('First piece. Three slides and then the catalog on screen.\nBackstage is CNCF Incubating, not graduated: someone in the room knows.', 'Primera pieza. Tres diapositivas y luego el catálogo en pantalla.\nBackstage es CNCF Incubating, no graduado: alguien en la sala lo sabe.'),
        },
        {
          id: 'backstage-role',
          layout: 'diagram',
          title: bi('Backstage: the front door', 'Backstage: la puerta de entrada'),
          lead: bi('It creates things. It does not run them.', 'Crea cosas. No las ejecuta.'),
          nodes: [
            { id: 'dev', icon: 'user', x: 3, y: 22, w: 34, h: 14, label: bi('Developer', 'Developer'), sub: bi('five fields', 'cinco campos') },
            { id: 'bs', icon: 'backstage', x: 56, y: 17, w: 44, h: 24, label: bi('Backstage', 'Backstage'), sub: bi('catalog + template', 'catálogo + plantilla'), tone: 'clay' },
            { id: 'o1', icon: 'github', x: 114, y: 1, w: 44, h: 12, label: bi('Repo', 'Repo'), sub: bi('agent, evals, infra', 'agent, evals, infra') },
            { id: 'o2', icon: 'foundry-project', x: 114, y: 16, w: 44, h: 12, label: bi('Foundry project', 'Proyecto Foundry'), sub: bi('custom action', 'acción propia'), tone: 'sage' },
            { id: 'o3', icon: 'ai-gateway', x: 114, y: 31, w: 44, h: 12, label: bi('Gateway key', 'Clave del gateway'), sub: bi('custom action', 'acción propia'), tone: 'sky' },
            { id: 'o4', icon: 'backstage', x: 114, y: 46, w: 44, h: 12, label: bi('Catalog entry', 'Entrada de catálogo'), sub: bi('owner, dependencies', 'dueño, dependencias') },
            { id: 'no', x: 56, y: 46, w: 44, h: 12, label: bi('No deploys, no evals', 'Sin despliegues ni evals'), tone: 'ghost' },
          ],
          edges: [
            { from: 'dev', to: 'bs', tone: 'clay' },
            { from: 'bs', to: 'o1', fromSide: 'r', toSide: 'l', tone: 'clay' },
            { from: 'bs', to: 'o2', fromSide: 'r', toSide: 'l', tone: 'clay' },
            { from: 'bs', to: 'o3', fromSide: 'r', toSide: 'l', tone: 'clay' },
            { from: 'bs', to: 'o4', fromSide: 'r', toSide: 'l', tone: 'clay' },
          ],
          caption: bi('What it offers: a catalog, a template, actions. What it enables: nobody asks permission to start.', 'Qué ofrece: catálogo, plantilla, acciones. Qué habilita: nadie pide permiso para empezar.'),
          note: bi(
            'Backstage does two things here: the catalog (who owns what) and the template (a form that creates things).\nOne form, four outputs. Two of them go through custom actions we wrote.\nThe dashed box is what it does not do. The moment the portal is the only place a rule exists, the rule is invisible in a pull request.\nA template is a product: it needs an owner, a version and a way to update the repos it generated.',
            'Backstage hace dos cosas aquí: el catálogo (quién es dueño de qué) y la plantilla (un formulario que crea cosas).\nUn formulario, cuatro salidas. Dos pasan por acciones propias que escribimos.\nLa caja punteada es lo que no hace. Cuando el portal es el único sitio donde existe una regla, la regla es invisible en una pull request.\nUna plantilla es un producto: necesita dueño, versión y una forma de actualizar los repos que generó.',
          ),
        },
        {
          id: 'backstage-catalog',
          layout: 'screenshot',
          title: bi('The catalog is the memory', 'El catálogo es la memoria'),
          image: 'shots/backstage-catalog.png',
          url: 'demo.backstage.io/catalog',
          callouts: [
            { x: 49.2, y: 36.3, title: bi('Owner', 'Dueño'), text: bi('Every component has a team.', 'Cada componente tiene un equipo.') },
            { x: 39.4, y: 36.3, title: bi('System', 'Sistema'), text: bi('What it belongs to.', 'A qué pertenece.') },
            { x: 65, y: 36.3, title: bi('Lifecycle', 'Ciclo de vida'), text: bi('How much to trust it.', 'Cuánto fiarse.') },
            { x: 91.2, y: 10.5, title: bi('Create', 'Create'), text: bi('The golden path starts here.', 'Aquí arranca el golden path.') },
          ],
          note: bi(
            'The screenshot is the public demo. Live we use our own portal, at backstage.k3rman.com.\nOne row per workload. Owner, system and lifecycle answer who do I call.\nThe Create button is the door to the template. In the live demo this is the portal running in k3s.',
            'La captura es de la demo pública. En vivo se usa el portal propio, en backstage.k3rman.com.\nUna fila por carga. Dueño, sistema y ciclo de vida responden a quién llamo.\nEl botón Create es la puerta a la plantilla. En la demo en vivo es el portal desplegado en k3s.',
          ),
        },
        {
          id: 'backstage-template',
          layout: 'diagram',
          title: bi('Five fields in, a repo out', 'Cinco campos entran, un repo sale'),
          lead: bi('personal_data changes what is generated.', 'personal_data cambia lo que se genera.'),
          nodes: [
            { id: 'f1', x: 3, y: 2, w: 36, h: 9, label: bi('name', 'name') },
            { id: 'f2', x: 3, y: 13, w: 36, h: 9, label: bi('owner', 'owner') },
            { id: 'f3', x: 3, y: 24, w: 36, h: 9, label: bi('model', 'model') },
            { id: 'f4', x: 3, y: 35, w: 36, h: 9, label: bi('tpm', 'tpm') },
            { id: 'f5', x: 3, y: 46, w: 36, h: 9, label: bi('personal_data', 'personal_data'), tone: 'clay' },
            { id: 'tpl', icon: 'template', x: 62, y: 17, w: 36, h: 24, label: bi('template.yaml', 'template.yaml'), tone: 'clay' },
            { id: 's1', x: 108, y: 2, w: 50, h: 9, label: bi('agent/ · prompt', 'agent/ · prompt') },
            { id: 's2', x: 108, y: 13, w: 50, h: 9, label: bi('evals/ · dataset + gate', 'evals/ · dataset + gate') },
            { id: 's3', x: 108, y: 24, w: 50, h: 9, label: bi('infra/ · project + quota', 'infra/ · proyecto + cuota') },
            { id: 's4', x: 108, y: 35, w: 50, h: 9, label: bi('.github/ · check', '.github/ · check') },
            { id: 's5', x: 108, y: 46, w: 50, h: 9, label: bi('catalog-info.yaml', 'catalog-info.yaml') },
          ],
          edges: [
            { from: 'f1', to: 'tpl' },
            { from: 'f2', to: 'tpl' },
            { from: 'f3', to: 'tpl' },
            { from: 'f4', to: 'tpl' },
            { from: 'f5', to: 'tpl', tone: 'clay' },
            { from: 'tpl', to: 's1', tone: 'clay' },
            { from: 'tpl', to: 's2', tone: 'clay' },
            { from: 'tpl', to: 's3', tone: 'clay' },
            { from: 'tpl', to: 's4', tone: 'clay' },
            { from: 'tpl', to: 's5', tone: 'clay' },
          ],
          caption: bi('The model comes from a list. The quota exists before the first invoice.', 'El modelo sale de una lista. La cuota existe antes de la primera factura.'),
          note: bi(
            'Every field that is missing is a decision someone makes in main on a Friday at 6pm.\nThe model is picked from the approved list, never typed.\npersonal_data adds the retention policy and the redaction step: that is the difference between a template and a form.\nWhat the template does not let you decide matters more than what it creates.',
            'Cada campo que falta es una decisión que alguien toma en main un viernes a las 18:00.\nEl modelo se elige de la lista aprobada, nunca se escribe.\npersonal_data añade la política de retención y el paso de redacción: esa es la diferencia entre plantilla y formulario.\nLo que la plantilla no te deja decidir importa más que lo que crea.',
          ),
        },
        {
          id: 'backstage-actions',
          layout: 'screenshot',
          title: bi('There is no Foundry action. You write it.', 'No hay acción de Foundry. La escribes tú.'),
          image: 'shots/backstage-actions.png',
          url: 'demo.backstage.io/create/actions',
          callouts: [
            { x: 29.8, y: 8.7, title: bi('Actions', 'Actions'), text: bi('Every step is an action.', 'Cada paso es una acción.') },
            { x: 14.4, y: 57.3, title: bi('catalog:register', 'catalog:register'), text: bi('Ships with Backstage.', 'Viene con Backstage.') },
            { x: 96, y: 18, title: bi('foundry:ensure-project', 'foundry:ensure-project'), text: bi('Search "foundry": nothing here. Ours: 116 lines.', 'Busca "foundry": nada aquí. La nuestra: 116 líneas.') },
          ],
          note: bi(
            'The Azure module of Backstage publishes to Azure DevOps. There is no official Foundry action.\nSo the platform team writes one: it calls the Foundry control plane with the platform app identity. 116 lines in foundry-project.ts, 102 in aigateway-key.ts.\nThe gateway action, aigateway-key.ts, follows the same rules: idempotent, fails closed, never returns the key.\nSaying we wrote it is more credible than implying a plugin exists.',
            'El módulo de Azure de Backstage publica en Azure DevOps. No hay acción oficial de Foundry.\nAsí que el equipo de plataforma escribe una: llama al plano de control de Foundry con la identidad de la app de plataforma. 116 líneas en foundry-project.ts, 102 en aigateway-key.ts.\nLa acción del gateway, aigateway-key.ts, sigue las mismas reglas: idempotente, falla cerrado, nunca devuelve la clave.\nDecir que la escribimos es más creíble que insinuar que hay un plugin.',
          ),
        },
        {
          id: 'action-code',
          layout: 'screenshot',
          title: bi('Four rules, written in the action', 'Cuatro reglas, escritas en la acción'),
          image: 'shots/github-action.png',
          url: 'github.com/Kerman-Sanjuan/backstage-foundry/blob/main/.../foundry-project.ts',
          callouts: [
            { x: 70, y: 61.9, title: bi('Idempotent', 'Idempotente'), text: bi('Run the template twice: still one project.', 'Lanza la plantilla dos veces: sigue habiendo un proyecto.') },
            { x: 70, y: 66, title: bi('Fails closed', 'Falla cerrado'), text: bi('No project, no repository.', 'Sin proyecto, no hay repositorio.') },
            { x: 70, y: 70.5, title: bi('Never returns a key', 'Nunca devuelve una clave'), text: bi('The pipeline uses federated OIDC.', 'El pipeline usa OIDC federado.') },
            { x: 70, y: 75, title: bi('No token limit here', 'Aquí no hay límite de tokens'), text: bi('That is the gateway policy.', 'Eso es la política del gateway.') },
          ],
          note: bi(
            'This is the real file on GitHub, 116 lines. The four rules are the comment at the top: they are the design, written where the code is.\nIdempotent: re-running the template must not create a second project.\nFails closed: a repository without a project is a repo whose infra cannot deploy.\nNever returns a key.\nSetting a quota in two places is how you get two answers: the token limit belongs to the gateway policy.',
            'Este es el fichero real en GitHub, 116 líneas. Las cuatro reglas son el comentario de arriba: son el diseño, escrito donde está el código.\nIdempotente: relanzar la plantilla no debe crear un segundo proyecto.\nFalla cerrado: un repo sin proyecto es un repo cuya infra no puede desplegarse.\nNunca devuelve una clave.\nPoner una cuota en dos sitios es como se consiguen dos respuestas: el límite de tokens es de la política del gateway.',
          ),
        },
      ],
    },
    {
      id: 'gateway',
      title: bi('AI Gateway', 'AI Gateway'),
      slides: [
        {
          id: 'gateway-section',
          layout: 'section',
          number: '04',
          title: bi('AI Gateway', 'AI Gateway'),
          lead: bi('It has its own session. Here, only what the platform has to guarantee.', 'Tiene su propia sesión. Aquí, solo lo que la plataforma tiene que garantizar.'),
          icon: 'ai-gateway',
          note: bi('Say it: this is not the gateway deep dive. Two slides: what the platform guarantees per team, and the policy as the contract. If someone wants the internals, point them to that session.', 'Dilo: esto no es el deep dive del gateway. Dos diapositivas: lo que la plataforma garantiza por equipo, y la política como contrato. Si alguien quiere las tripas, remite a esa sesión.'),
        },
        {
          id: 'gateway-map',
          layout: 'diagram',
          title: bi('The gateway sees who is calling', 'El gateway ve quién llama'),
          lead: bi('What it offers: limits, attribution, stable aliases.', 'Qué ofrece: límites, atribución, alias estables.'),
          nodes: [
            { id: 'zgw', icon: 'ai-gateway', x: 46, y: 1, w: 66, h: 47, label: bi('Azure AI Gateway', 'Azure AI Gateway'), tone: 'zone', accent: 'sky' },
            { id: 'a', icon: 'app', x: 3, y: 4, w: 36, h: 11, label: bi('Team A app', 'App equipo A') },
            { id: 'b', icon: 'app', x: 3, y: 19, w: 36, h: 11, label: bi('Team B app', 'App equipo B') },
            { id: 'c', x: 3, y: 48, w: 36, h: 10, label: bi('Team C', 'Equipo C'), sub: bi('holds a key', 'tiene una clave'), tone: 'ghost' },
            { id: 'i1', x: 50, y: 8, w: 58, h: 8.5, label: bi('1 · who is calling', '1 · quién llama'), tone: 'sky' },
            { id: 'i2', x: 50, y: 18, w: 58, h: 8.5, label: bi('2 · tokens/min per caller', '2 · tokens/min por llamante'), tone: 'sky' },
            { id: 'i3', x: 50, y: 28, w: 58, h: 8.5, label: bi('3 · the key is the counter', '3 · la clave es el contador'), tone: 'sky' },
            { id: 'i4', x: 50, y: 38, w: 58, h: 8.5, label: bi('4 · managed identity', '4 · identidad gestionada'), tone: 'sky' },
            { id: 'f', icon: 'ai-foundry', x: 124, y: 1, w: 34, h: 57, label: bi('Foundry', 'Foundry'), sub: bi('deployments\nquota', 'despliegues\ncuota'), tone: 'sage' },
          ],
          edges: [
            { from: 'a', to: 'zgw', tone: 'sky' },
            { from: 'b', to: 'zgw', tone: 'sky' },
            { from: 'i4', to: 'f', tone: 'sage' },
            { from: 'c', to: 'f', label: bi('bypass', 'bypass'), tone: 'clay', dashed: true },
          ],
          caption: bi('What it enables: a new team shares capacity and cannot spend without limit.', 'Qué habilita: un equipo nuevo comparte capacidad y no puede gastar sin límite.'),
          note: bi(
            'Ninety seconds, no more: the gateway has its own session.\nFour things happen inside: the caller shows up with a key or an Entra token, the token limit is counted per caller, the gateway reaches Foundry with its own identity, and Monitoring books the calls to that key. Over the limit: 429 with Retry-After, and the backend is never called.\nThe key identifies the caller; it does not scope permissions: one key opens everything published on the gateway. Per-model permissions are Entra ID.\nTeam C keeps its own key to the model endpoint: it skips everything. Closing that is local_auth_enabled = false on Foundry plus RBAC, and Azure Policy against direct deployments in spoke projects. Governance, not a gateway feature.\nFor a single team, Foundry quotas are enough: the gateway earns its place when several callers share capacity.',
            'Noventa segundos, ni uno más: el gateway tiene su propia sesión.\nDentro pasan cuatro cosas: el llamante se presenta con una clave o con un token de Entra, el límite de tokens se cuenta por llamante, el gateway llega a Foundry con su propia identidad y Monitoring apunta las llamadas a esa clave. Al pasarse: 429 con Retry-After, y el backend no se llega a llamar.\nLa clave identifica al que llama; no acota permisos: una clave abre todo lo publicado en el gateway. Los permisos por modelo son Entra ID.\nEl equipo C tiene su propia clave del endpoint del modelo: se salta todo. Cerrarlo es local_auth_enabled = false en Foundry más RBAC, y Azure Policy contra despliegues directos en los proyectos spoke. Gobierno, no una función del gateway.\nPara un solo equipo bastan las cuotas de Foundry: el gateway se justifica cuando varios llamantes comparten capacidad.',
          ),
        },
        {
          id: 'gateway-portal',
          layout: 'screenshot',
          title: bi('The counter, where it is read', 'El contador, donde se lee'),
          image: 'shots/aigateway-monitoring.png',
          url: 'ai.gateway.azure.com · Monitoring',
          callouts: [
            { x: 21.5, y: 16, title: bi('Whose numbers', 'De quién son'), text: bi('The picker decides: one key, one Entra identity, or all of them.', 'El selector decide: una clave, una identidad de Entra, o todas.') },
            { x: 30, y: 30.5, title: bi('Cost, estimated', 'Coste, estimado'), text: bi('The gateway prices the tokens it saw. To steer by, not to invoice.', 'El gateway pone precio a los tokens que vio. Para decidir, no para facturar.') },
            { x: 86.5, y: 31, title: bi('What a policy stopped', 'Lo que una política paró'), text: bi('Blocked calls are counted too: the same screen proves the limit ran.', 'Las llamadas bloqueadas también cuentan: la misma pantalla prueba que el límite actuó.') },
            { x: 60, y: 70, title: bi('Shape of the day', 'La forma del día'), text: bi('Volume per minute. Without it, the first sign of a runaway agent is the invoice.', 'Volumen por minuto. Sin esto, la primera señal de un agente desbocado es la factura.') },
          ],
          note: bi(
            'The capture is the product portal, on Microsoft\'s sample tenant: read the screen, not the numbers. Live, the same screen with our gateway in the switcher.\nFour things, four questions: whose numbers, how much estimated money, what the policies refused, and what the day looked like.\nCost is an estimate computed from the tokens the gateway saw: it is a fence, not an accountant. Say it before someone asks.\nAnd this screen is why the key matters: the counter is keyed on what the caller presents, so the report has a name on it.',
            'La captura es el portal del producto, con el tenant de ejemplo de Microsoft: se lee la pantalla, no las cifras. En vivo, la misma pantalla con nuestro gateway en el selector.\nCuatro cosas, cuatro preguntas: de quién son los números, cuánto dinero estimado, qué rechazaron las políticas y qué forma tuvo el día.\nEl coste es una estimación calculada con los tokens que vio el gateway: es una valla, no un contable. Dilo antes de que alguien pregunte.\nY esta pantalla es el motivo de que la clave importe: el contador se apoya en lo que presenta el llamante, así que el informe lleva un nombre.',
          ),
        },
        {
          id: 'gateway-policy',
          layout: 'code',
          title: bi('The policy is code', 'La política es código'),
          lead: bi('Tokens, not requests. One counter per caller.', 'Tokens, no peticiones. Un contador por llamante.'),
          code: {
            title: bi('platform/policies/ai-gateway-policies.json', 'platform/policies/ai-gateway-policies.json'),
            lines: [
              '[',
              '  { "type": "tokenLimit", "scope": "workspace",',
              '    "count": 20000, "period": "minute", "counterKey": ["identity"] },',
              '  { "type": "requestRateLimit", "scope": "workspace",',
              '    "count": 120, "period": "minute", "counterKey": ["identity"] },',
              '  { "type": "costLimit", "id": "team-monthly-spend",',
              '    "scope": "workspace", "amount": 25,',
              '    "period": "month", "counterKey": ["identity"] },',
              '  { "type": "costLimit", "id": "gateway-monthly-spend",',
              '    "scope": "workspace", "amount": 5,',
              '    "period": "month", "counterKey": [] }',
              ']',
            ],
            highlight: [2, 10],
          },
          note: bi(
            'A 200 token answer and a 30 000 token summary are one request each: any limit in requests limits nothing.\nFour policies, three ideas. counterKey identity gives one counter per caller, so the limit and the spend belong to a team and not to the gateway. counterKey empty is the shared counter: five dollars a month for the whole gateway, the ceiling nobody walks past.\nAnd the two policies with a month are money, not requests. That is not a preference, it is the API: costLimit accepts month, requestRateLimit only accepts minute, hour, day or an ISO duration, and its window cannot exceed 300 seconds. A monthly request quota does not exist, so the request policy is a rate that stops hammering and the monthly guarantee is the cost ceiling.\nThe key is what the counter is keyed on, so its name travels with the cost report and with the telemetry. The cost limit is an estimate: admitted or concurrent requests can overshoot it. A fence, not an accountant.\nAnd the key identifies the caller, it does not scope permissions: one key opens everything published on the gateway. Per-model permissions are Entra ID.',
            'Una respuesta de 200 tokens y un resumen de 30 000 son una petición cada uno: un límite en peticiones no limita nada.\nCuatro políticas, tres ideas. counterKey identity da un contador por llamante, así que el límite y el gasto son del equipo y no del gateway. counterKey vacío es el contador compartido: cinco dólares al mes para todo el gateway, la valla por la que nadie pasa.\nY las dos políticas con mes son dinero, no peticiones. No es una preferencia, es la API: costLimit acepta month, requestRateLimit solo acepta minute, hour, day o una duración ISO, y su ventana no puede pasar de 300 segundos. Un cupo mensual de peticiones no existe, así que la política de peticiones es un ritmo que evita el machaque y la garantía mensual es el techo de coste.\nLa clave es sobre lo que se cuenta, así que su nombre viaja con el informe de coste y con la telemetría. El límite de coste es una estimación: peticiones admitidas o concurrentes pueden pasarse. Una valla, no un contable.\nY la clave identifica al que llama, no acota permisos: una clave abre todo lo publicado en el gateway. Los permisos por modelo son Entra ID.',
          ),
        },
        {
          id: 'gateway-limit',
          layout: 'screenshot',
          title: bi('The limit has a name, a window and a counter', 'El límite tiene nombre, ventana y contador'),
          image: 'shots/aigateway-cost-limit.png',
          url: 'ai.gateway.azure.com · Policies · Cost limit',
          callouts: [
            { x: 80, y: 20.5, title: bi('Trigger and answer', 'Disparo y respuesta'), text: bi('The budget is reached: 403. Not 429, which is a rate.', 'Se llega al presupuesto: 403. No 429, que es un ritmo.') },
            { x: 33, y: 46.5, title: bi('Money and window', 'Dinero y ventana'), text: bi('Five dollars a day in the sample. The window is part of the policy.', 'Cinco dólares al día en el ejemplo. La ventana es parte de la política.') },
            { x: 33, y: 53.5, title: bi('Counted by caller', 'Contado por llamante'), text: bi('Every team gets its own. The shared ceiling is the policy with no counter key.', 'Cada equipo tiene el suyo. El techo compartido es la política sin clave de contador.') },
            { x: 45, y: 87, title: bi('Written exceptions', 'Excepciones escritas'), text: bi('A key can carry a bigger budget. Written, reviewed, in the repository.', 'Una clave puede llevar más presupuesto. Escrito, revisado, en el repositorio.') },
          ],
          note: bi(
            'This is the policy from the previous slide, read back from the portal: same JSON, seen as a contract. Sample tenant, again.\nFour things to point at: the trigger and the status code, the amount and the window, what the counter is keyed on, and the overrides.\n403 and not 429 is the whole difference between a quota and a rate. 429 is try again in ten seconds; 403 here means this month is closed for that caller.\nThe portal also says out loud that concurrent requests can overshoot the budget: it is a fence, not an accountant. Same sentence as the code slide.\nOverrides are where a real platform rots: a team asks for more, someone grants it in the portal, and the exception lives nowhere. In our repo it is a line in a file, and it goes through a pull request.',
            'Es la política de la diapositiva anterior, leída de vuelta en el portal: el mismo JSON, visto como contrato. Otra vez el tenant de ejemplo.\nCuatro cosas que señalar: el disparo y el código de estado, el importe y la ventana, sobre qué se cuenta, y las excepciones.\n403 y no 429 es toda la diferencia entre un cupo y un ritmo. 429 es vuelve en diez segundos; un 403 aquí significa que a ese llamante se le ha cerrado el mes.\nEl portal dice además en voz alta que las peticiones concurrentes pueden pasarse del presupuesto: es una valla, no un contable. La misma frase que en la diapositiva del código.\nLas excepciones son donde se pudre una plataforma de verdad: un equipo pide más, alguien se lo concede en el portal, y la excepción no vive en ningún sitio. En nuestro repo es una línea de un fichero, y pasa por una pull request.',
          ),
        },
      ],
    },
    {
      id: 'foundry',
      title: bi('Foundry', 'Foundry'),
      slides: [
        {
          id: 'foundry-section',
          layout: 'section',
          number: '05',
          title: bi('Foundry', 'Foundry'),
          lead: bi('Where the models run, and where each team has its own project.', 'Donde se ejecutan los modelos y donde cada equipo tiene su proyecto.'),
          icon: 'ai-foundry',
          note: bi('Third piece. Resource for governance, project for development.', 'Tercera pieza. Recurso para el gobierno, proyecto para el desarrollo.'),
        },
        {
          id: 'foundry-map',
          layout: 'diagram',
          title: bi('Foundry: resource and projects', 'Foundry: recurso y proyectos'),
          lead: bi('What it offers: models, projects, traces, evaluations.', 'Qué ofrece: modelos, proyectos, trazas, evaluaciones.'),
          nodes: [
            { id: 'res', icon: 'ai-foundry', x: 0, y: 1, w: 108, h: 57, label: bi('Foundry resource · governance', 'Recurso Foundry · gobierno'), tone: 'zone', accent: 'sage' },
            { id: 'dep', icon: 'foundry-models', x: 4, y: 9, w: 32, h: 46, label: bi('Model\ndeployments', 'Despliegues\nde modelos'), sub: bi('gpt-4o-mini\ngpt-4o\no4-mini\nquota (tpm)', 'gpt-4o-mini\ngpt-4o\no4-mini\ncuota (tpm)'), tone: 'sage' },
            { id: 'p1', icon: 'foundry-project', x: 46, y: 9, w: 58, h: 13, label: bi('Project: team A, dev', 'Proyecto: equipo A, dev'), sub: bi('agents, datasets, evals', 'agentes, datasets, evals') },
            { id: 'p2', icon: 'foundry-project', x: 46, y: 25, w: 58, h: 13, label: bi('Project: team A, pro', 'Proyecto: equipo A, pro'), sub: bi('same team, other environment', 'mismo equipo, otro entorno') },
            { id: 'p3', icon: 'foundry-project', x: 46, y: 41, w: 58, h: 13, label: bi('Project: team B, dev', 'Proyecto: equipo B, dev'), sub: bi('its own quota and RBAC', 'su propia cuota y RBAC') },
            { id: 'tr', icon: 'app-insights', x: 116, y: 9, w: 42, h: 13, label: bi('OTel traces', 'Trazas OTel'), sub: bi('App Insights', 'App Insights') },
            { id: 'ev', x: 116, y: 25, w: 42, h: 13, label: bi('Evaluations', 'Evaluaciones'), sub: bi('per project', 'por proyecto') },
            { id: 'net', x: 116, y: 41, w: 42, h: 13, label: bi('Network, identity', 'Red, identidad'), sub: bi('platform team', 'equipo de plataforma'), tone: 'ghost' },
          ],
          edges: [
            { from: 'dep', to: 'p1', tone: 'sage' },
            { from: 'dep', to: 'p2', tone: 'sage' },
            { from: 'dep', to: 'p3', tone: 'sage' },
            { from: 'p1', to: 'tr' },
            { from: 'p2', to: 'ev' },
            { from: 'res', to: 'net', dashed: true },
          ],
          caption: bi('What it enables: the team works in its project without touching network or identity.', 'Qué habilita: el equipo trabaja en su proyecto sin tocar red ni identidad.'),
          note: bi(
            'Three boundaries.\nResource: governance. Network, encryption, model deployments, quota. The platform team owns it.\nProject: development. Agents, datasets, evaluations. One per team and per environment.\nRepository: accountability. Foundry cannot see who answers for a workload; Backstage can.\nConfusing resource and project is the expensive mistake: a shared project where nobody owns the quota, or a resource per team and no control of egress.',
            'Tres fronteras.\nRecurso: gobierno. Red, cifrado, despliegues de modelos, cuota. Es del equipo de plataforma.\nProyecto: desarrollo. Agentes, datasets, evaluaciones. Uno por equipo y por entorno.\nRepositorio: responsabilidad. Foundry no ve quién responde por una carga; Backstage sí.\nConfundir recurso y proyecto es el error caro: un proyecto compartido sin dueño de la cuota, o un recurso por equipo y sin control de salida.',
          ),
        },
        {
          id: 'foundry-terraform',
          layout: 'code',
          title: bi('The boundary, in Terraform', 'La frontera, en Terraform'),
          lead: bi('No public network, no local keys. The project lives inside the resource.', 'Sin red pública, sin claves locales. El proyecto vive dentro del recurso.'),
          code: {
            title: bi('platform/terraform/foundry.tf (extract)', 'platform/terraform/foundry.tf (extracto)'),
            lines: [
              'resource "azurerm_cognitive_account" "foundry" {',
              '  kind                               = "AIServices"',
              '  public_network_access_enabled      = false',
              '  local_auth_enabled                 = false',
              '  outbound_network_access_restricted = true',
              '}',
              '',
              'resource "azurerm_cognitive_account_project" "team" {',
              '  cognitive_account_id = azurerm_cognitive_account.foundry.id',
              '}',
            ],
            highlight: [2, 3, 4, 8],
          },
          note: bi(
            'It is applied for real, from the pipeline, against a subscription: up creates it, down deletes it. It is the shape of the boundary, not a module for production. Say it.\nTerraform plan against your own subscription is the first thing to run, and the first thing to expect to change: resource providers move.\nNote what is not here: no per-team token limit. The deployment quota is a ceiling; the per-caller split is a gateway policy.',
            'Se aplica de verdad, desde la pipeline y contra una suscripción: up lo levanta, down lo borra. Es la forma de la frontera, no un módulo para producción. Dilo.\nTerraform plan contra tu propia suscripción es lo primero que hay que ejecutar, y lo primero que cambiará: los resource providers se mueven.\nFíjate en lo que no está: no hay límite de tokens por equipo. La cuota del despliegue es un techo; el reparto por llamante es una política del gateway.',
          ),
        },
      ],
    },
    {
      id: 'demos',
      title: bi('Demos', 'Demos'),
      slides: [
        {
          id: 'demos-section',
          layout: 'section',
          number: '06',
          title: bi('Demos', 'Demos'),
          lead: bi('Everything running, nothing slides.', 'Todo funcionando, nada de diapositivas.'),
          note: bi(
            'Section six. Open every tab before the session: the API with its 501, Backstage, Azure and GitHub. Nothing is built on stage.\nDemo 1 starts at the API, not at the portal: the problem first, then the form.',
            'Sección seis. Abre todas las pestañas antes de la sesión: la API con su 501, Backstage, Azure y GitHub. Nada se construye en el escenario.\nLa demo 1 empieza en la API, no en el portal: primero el problema, luego el formulario.',
          ),
        },
        {
          id: 'enablement',
          layout: 'split',
          title: bi('The meeting app already exists', 'La app de reuniones ya existe'),
          lead: bi(
            'What is missing is not the model. It is the permission, the endpoint and the counter.',
            'Lo que falta no es el modelo. Es el permiso, el endpoint y el contador.',
          ),
          left: {
            title: bi('What the team has', 'Lo que el equipo ya tiene'),
            items: [
              bi('An API in production, with its repo and its owner', 'Una API en producción, con su repo y su dueño'),
              bi('Endpoints that return meetings and decisions', 'Endpoints que devuelven reuniones y decisiones'),
              bi('A 501 where the AI should be', 'Un 501 donde debería estar la IA'),
            ],
          },
          right: {
            title: bi('What it cannot do alone', 'Lo que no puede hacer solo'),
            items: [
              bi('Create a project inside the shared Foundry resource', 'Crear un proyecto dentro del recurso compartido de Foundry'),
              bi('Get a key that counts its tokens and its spend', 'Obtener una clave que cuente sus tokens y su gasto'),
              bi('Reach the model without opening the network', 'Llegar al modelo sin abrir la red'),
            ],
          },
          caption: bi('The platform does not write the API. It enables it.', 'La plataforma no escribe la API. La habilita.'),
          note: bi(
            'The protagonist is the team, not the platform. It already has an API in production, with a repo and an owner. The AI endpoint is a 501.\nThe wall is not the model: it is the project, the key and the network. That is what the platform gives.\nSay it before the demo: the form will not write their API. It gives it the capability and a reference implementation. The team keeps its code.',
            'El protagonista es el equipo, no la plataforma. Ya tiene una API en producción, con repo y dueño. El endpoint de IA es un 501.\nLa pared no es el modelo: es el proyecto, la clave y la red. Eso es lo que da la plataforma.\nDilo antes de la demo: el formulario no escribe su API. Le da la capacidad y una implementación de referencia. El código sigue siendo del equipo.',
          ),
        },
        {
          id: 'demo-1',
          layout: 'demo',
          title: bi('Demo 1: from an API without AI to an API with AI', 'Demo 1: de una API sin IA a una API con IA'),
          lead: bi(
            'The meeting app already exists. The form gives it the project, the key and the reference implementation.',
            'La app de reuniones ya existe. El formulario le da el proyecto, la clave y la implementación de referencia.',
          ),
          stops: [
            {
              where: 'Terminal',
              text: bi(
                'The API today: /meetings returns the transcript, /decisions returns 501. A direct call has no endpoint and no key',
                'La API hoy: /meetings devuelve la transcripción, /decisions devuelve 501. La llamada directa no tiene endpoint ni clave',
              ),
            },
            {
              where: 'Backstage',
              text: bi(
                'Catalog: the API and its owner. Create, then the template with the workload',
                'Catálogo: la API y su dueño. Create y luego la plantilla con el workload',
              ),
            },
            {
              where: 'Backstage',
              text: bi(
                'Five fields, and the steps in green: project, key, reference repo, catalog',
                'Cinco campos, y los pasos en verde: proyecto, clave, repo de referencia, catálogo',
              ),
            },
            {
              where: 'Azure',
              text: bi(
                'Foundry: the new project. Gateway: the key with its expiry date',
                'Foundry: el proyecto nuevo. Gateway: la clave con su fecha de caducidad',
              ),
            },
            {
              where: 'Terminal',
              text: bi(
                'The existing API with the gateway URL and the key: /decisions returns 200',
                'La API existente con la URL del gateway y la clave: /decisions devuelve 200',
              ),
            },
            {
              where: 'Azure',
              text: bi(
                'Monitoring: the call attributed to the team key',
                'Monitoring: la llamada atribuida a la clave del equipo',
              ),
            },
          ],
          fallback: bi(
            'If the form fails: the API already returns 501; show the project and the key in Azure and tell the rest. Demo 2 does not depend on this.',
            'Si el formulario falla: la API ya devuelve 501; enseña el proyecto y la clave en Azure y cuenta el resto. La demo 2 no depende de esto.',
          ),
          note: bi(
            'Open every tab before the session and run the template once ten minutes before: a cold Backstage is slow, and the portal serves the template from its catalog database, so a freshly deployed image can still answer with the previous version for a minute.\nBefore the demo, leave the API answering 501 on /decisions. That is the before state, and it is real: the code has no AI. The wall is not the model, it is the project, the key and the network.\nLab state, 29 November: the template completes all five steps for real, and it created the project, its gateway key, the repository and the catalog entry. The GitHub token already carries the workflow scope. The step that can be slow is the project: the first time, Azure takes minutes.\nThe repo the template creates is the reference implementation, not the team API. Say it: the platform enables the API, it does not replace it.\nThe key handoff is the one manual step: the action returns the name, not the value. Read it in the gateway, put it in the API environment, and call /decisions. Twenty seconds.\nSay what is real and what is not: this demo touches Backstage, GitHub and Azure, and it is the one that can fail. The existing API is staged; the project, the key and the counter are real.',
            'Abre todas las pestañas antes de la sesión y lanza la plantilla una vez diez minutos antes: un Backstage en frío es lento, y el portal sirve la plantilla desde la base de datos de su catálogo, así que una imagen recién desplegada puede responder con la versión anterior durante un minuto.\nAntes de la demo, deja la API contestando 501 en /decisions. Ese es el estado de antes, y es real: el código no tiene IA. La pared no es el modelo, es el proyecto, la clave y la red.\nEstado del laboratorio, 29 de noviembre: la plantilla completa los cinco pasos de verdad y creó el proyecto, su clave en el gateway, el repositorio y la entrada en el catálogo. El token de GitHub ya lleva scope workflow. Lo que puede tardar es el paso del proyecto: la primera vez Azure tarda minutos.\nEl repo que crea la plantilla es la implementación de referencia, no la API del equipo. Dilo: la plataforma habilita la API, no la sustituye.\nEl traspaso de la clave es el único paso manual: la acción devuelve el nombre, no el valor. Léela en el gateway, pónla en el entorno de la API y llama a /decisions. Veinte segundos.\nDi qué es real y qué no: esta demo toca Backstage, GitHub y Azure, y es la que puede fallar. La API existente es puesta en escena; el proyecto, la clave y el contador son reales.',
          ),
        },
        {
          id: 'demo-2',
          layout: 'demo',
          title: bi('Demo 2: the counter the form left behind', 'Demo 2: el contador que dejó el formulario'),
          lead: bi('Two teams, two keys, one model. Nobody opened a ticket.', 'Dos equipos, dos claves, un modelo. Nadie abrió un ticket.'),
          stops: [
            { where: 'Terminal', text: bi('Call with the key the template just created: 200, and Monitoring knows whose it is', 'Llamar con la clave que acaba de crear la plantilla: 200, y Monitoring ya sabe de quién es') },
            { where: 'Terminal', text: bi('The same key over the limit: 429, Retry-After, and the other team is unaffected', 'La misma clave por encima del límite: 429, Retry-After, y el otro equipo no se entera') },
            { where: 'Azure', text: bi('Monitoring: calls and estimated cost per key', 'Monitoring: llamadas y coste estimado por clave') },
          ],
          fallback: bi('If the gateway does not answer: the policy slide, and one sentence. The form already gave the team its counter.', 'Si el gateway no responde: la diapositiva de la política y una frase. El formulario ya le dio al equipo su contador.'),
          note: bi(
            'Ninety seconds, no more: the internals have their own session. Here the point is that the form already left the team its counter and its name in the telemetry.\nRead the key name in Monitoring out loud, then the team in the catalog. The two names match: that is the whole argument.\nNo token headers: those belong to API Management. In the AI Gateway the counters are read in Monitoring and in metrics. Do not promise a header you have not seen.\nRecipe verified on 29 November: four 6,000 token requests with the team-a key spend the 20,000 of the minute, and the fifth answers 429 with Retry-After: 10. In the same minute, team-b answers 200. The request rate limit did not fire even at 250 per minute: the one that bites in the demo is tokens.\nIf we are behind, this is the first demo that goes.\nIt needs the environment up: the workflow creates it a few minutes earlier, and the status action reads it back.',
            'Noventa segundos, ni uno más: las tripas tienen su propia sesión. Aquí lo importante es que el formulario ya dejó al equipo su contador y su nombre en la telemetría.\nLee en voz alta el nombre de la clave en Monitoring, y luego el equipo en el catálogo. Coinciden: ese es todo el argumento.\nSin cabeceras de tokens: esas son de API Management. En AI Gateway los contadores se leen en Monitoring y en métricas. No prometas una cabecera que no has visto.\nReceta probada el 29 de noviembre: cuatro peticiones de 6.000 tokens con la clave de team-a gastan los 20.000 del minuto, y la quinta recibe 429 con Retry-After: 10. En el mismo minuto, team-b contesta 200. El límite de peticiones no disparó ni a 250 por minuto: el que muerde en la demo es el de tokens.\nSi vamos tarde, esta es la primera demo que se cae.\nNecesita el entorno arriba: se levanta con el workflow unos minutos antes, y el estado se consulta con la acción status.',
          ),
        },
        {
          id: 'gate',
          layout: 'code',
          title: bi('The gate fits in eight lines', 'El gate cabe en ocho líneas'),
          lead: bi('A metric is above its floor or below it. There is no "review later".', 'Una métrica está por encima de su mínimo o por debajo. No existe "lo miramos luego".'),
          code: {
            title: bi('evals/thresholds.yaml', 'evals/thresholds.yaml'),
            lines: [
              'dataset: dataset.jsonl',
              'evaluators:',
              '  schema_valid:     { min: 1.00 }',
              '  decisions_recall: { min: 0.80 }',
              '  owner_accuracy:   { min: 0.75 }',
              '  invented_owners:  { max: 0 }',
            ],
            highlight: [5],
          },
          note: bi(
            'Four deterministic metrics. No LLM judge in the merge path: a required check must be reproducible.\ninvented_owners is a count with threshold zero: an average over twenty cases hides an invented name.\nRequired in main, or it is a comment. Latency and cost are reported, not gated.\nThe gate only runs on PRs that touch agent or evals.',
            'Cuatro métricas deterministas. Sin juez LLM en el merge: un check requerido tiene que ser reproducible.\ninvented_owners es un conteo con umbral cero: una media sobre veinte casos esconde un nombre inventado.\nRequerido en main, o es un comentario. La latencia y el coste se reportan, no bloquean.\nEl gate solo se ejecuta en las PR que tocan agent o evals.',
          ),
        },
        {
          id: 'gate-fail',
          layout: 'code',
          title: bi('A cheaper prompt, and the gate says no', 'Un prompt más barato, y el gate dice que no'),
          lead: bi('Branch demo/gate-fails. Two metrics fall below their floor.', 'Rama demo/gate-fails. Dos métricas caen bajo su mínimo.'),
          code: {
            title: bi('demo/gate-fails · exit 1', 'demo/gate-fails · exit 1'),
            lines: [
              '$ make demo',
              'schema_valid           1.000   >= 1.00   PASS',
              'decisions_recall       0.625   >= 0.80   FAIL',
              'owner_accuracy         0.925   >= 0.75   PASS',
              'invented_owners            3   <= 0      FAIL',
              'c03  invented owner: Carlos Mendoza',
              'c07  invented owner: Patricia Gil',
              'c17  invented owner: Álvaro Sanz',
              'GATE: FAIL',
              '2 metric(s) below threshold: decisions_recall, invented_owners',
            ],
            highlight: [2, 4, 8],
          },
          note: bi(
            'Real output from the demo/gate-fails branch. The fixtures are synthetic (the repo was built without an Azure subscription): they prove the gate works, not that a model works. Say so.\nNext: the demo, in the browser.',
            'Salida real de la rama demo/gate-fails. Los fixtures son sintéticos (el repo se construyó sin suscripción de Azure): demuestran que el gate funciona, no que un modelo funcione. Dilo.\nLo siguiente: la demo, en el navegador.',
          ),
        },
        {
          id: 'pr-gate',
          layout: 'screenshot',
          title: bi('The real pull request', 'La pull request real'),
          image: 'shots/github-pr.png',
          url: 'github.com/Kerman-Sanjuan/backstage-foundry/pull/1',
          callouts: [
            { x: 53, y: 28.4, title: bi('The branch', 'La rama'), text: bi('demo/gate-fails: a cheaper prompt.', 'demo/gate-fails: un prompt más barato.') },
            { x: 39.5, y: 38, title: bi('Checks', 'Checks'), text: bi('The evaluation gate runs on this PR.', 'El gate de evaluación corre en esta PR.') },
            { x: 70.5, y: 91, title: bi('The red cross', 'La cruz roja'), text: bi('The commit fails. It cannot merge.', 'El commit falla. No puede mergearse.') },
          ],
          note: bi(
            'The real pull request #1 of the repository, open and red. It is public: anyone can look at it after the talk.\nThe description says what a person would write: a cheaper prompt, 40% fewer tokens. The gate does not care about the intention.\nFor the demo, open this page live and refresh. The branch protection is what makes the gate binding; the screenshot shows the failing commit.',
            'La pull request real número 1 del repositorio, abierta y en rojo. Es pública: cualquiera puede mirarla después de la charla.\nLa descripción dice lo que escribiría una persona: un prompt más barato, 40% menos de tokens. Al gate no le importa la intención.\nEn la demo, abre esta página en vivo y refresca. La protección de rama es lo que hace que el gate obligue; la captura muestra el commit que falla.',
          ),
        },
        {
          id: 'demo-3',
          layout: 'demo',
          title: bi('Demo 3: a pull request that cannot merge', 'Demo 3: una pull request que no puede mergearse'),
          lead: bi('A check that warns is not a check. It is a comment with better formatting.', 'Un check que avisa no es un check. Es un comentario con mejor formato.'),
          stops: [
            { where: 'GitHub', text: bi('The open pull request, with the red check', 'La pull request abierta, con el check en rojo') },
            { where: 'GitHub', text: bi('The Merge button, blocked by branch protection', 'El botón de merge, bloqueado por la protección de rama') },
            { where: 'Terminal', text: bi('Read why it is red: the three invented owners', 'Leer por qué está rojo: los tres nombres inventados') },
          ],
          fallback: bi('The pull request is open and red before the session. It is a browser refresh.', 'La pull request está abierta y en rojo antes de la sesión. Es refrescar el navegador.'),
          note: bi(
            'This is the demo that carries the talk. It does not need Azure to be up.\nThe pull request from demo/gate-fails is open and red, not merged, not closed.\nThe line to land: a check that warns is not a check, it is a comment with better formatting.\nIf there is no time: cut demo 1 and keep this one.',
            'Esta es la demo que sostiene la charla. No necesita que Azure esté arriba.\nLa pull request de demo/gate-fails está abierta y en rojo, ni mergeada ni cerrada.\nLa frase que cierra: un check que avisa no es un check, es un comentario con mejor formato.\nSi falta tiempo: quita la demo 1 y quédate con esta.',
          ),
        },
      ],
    },
    {
      id: 'after',
      title: bi('With ten teams', 'Con diez equipos'),
      slides: [
        {
          id: 'after-section',
          layout: 'section',
          number: '07',
          title: bi('With ten teams', 'Con diez equipos'),
          lead: bi('Lineage, updates and limits.', 'Linaje, actualizaciones y límites.'),
          note: bi('Section seven. What happens after the demo, when there are ten teams.', 'Sección siete. Lo que pasa después de la demo, cuando hay diez equipos.'),
        },
        {
          id: 'lineage',
          layout: 'diagram',
          title: bi('Lineage is traceability', 'Linaje es trazabilidad'),
          lead: bi('Behind every result: team, model, change, request.', 'Detrás de cada resultado: equipo, modelo, cambio, petición.'),
          nodes: [
            { id: 'r', x: 62, y: 4, w: 36, h: 52, label: bi('A result', 'Un resultado'), sub: bi('in production', 'en producción'), tone: 'clay' },
            { id: 'cat', icon: 'backstage', x: 3, y: 4, w: 46, h: 15, label: bi('Catalog', 'Catálogo'), sub: bi('who owns it?', '¿quién es dueño?'), tone: 'clay' },
            { id: 'repo', icon: 'github', x: 3, y: 41, w: 46, h: 15, label: bi('Repository', 'Repositorio'), sub: bi('which prompt, which eval?', '¿qué prompt, qué eval?') },
            { id: 'tr', icon: 'ai-foundry', x: 111, y: 4, w: 46, h: 15, label: bi('Foundry traces', 'Trazas de Foundry'), sub: bi('what happened?', '¿qué pasó?'), tone: 'sage' },
            { id: 'gw', icon: 'ai-gateway', x: 111, y: 41, w: 46, h: 15, label: bi('Gateway', 'Gateway'), sub: bi('who spent what?', '¿quién gastó cuánto?'), tone: 'sky' },
          ],
          edges: [
            { from: 'cat', to: 'r', tone: 'clay' },
            { from: 'repo', to: 'r' },
            { from: 'tr', to: 'r', tone: 'sage' },
            { from: 'gw', to: 'r', tone: 'sky' },
          ],
          caption: bi('Not data lineage. Traceability: team, model, change and request.', 'No es linaje de datos. Es trazabilidad: equipo, modelo, cambio y petición.'),
          note: bi(
            'Say clearly: this is not data lineage, it is traceability. If someone asks about data lineage, that is another conversation.\nTwo questions, two places: why is this answer wrong (traces), how much does team X spend (gateway).\nOne dashboard for both is a dashboard nobody uses.\nThe gateway adds the team as a header so traces and cost can be joined.',
            'Di claro: esto no es linaje de datos, es trazabilidad. Si preguntan por linaje de datos, es otra conversación.\nDos preguntas, dos sitios: por qué esta respuesta es mala (trazas), cuánto gasta el equipo X (gateway).\nUn dashboard para las dos es un dashboard que nadie usa.\nEl gateway añade el equipo como cabecera para poder cruzar trazas y coste.',
          ),
        },
        {
          id: 'after',
          layout: 'story',
          title: bi('When the template changes', 'Cuando cambia la plantilla'),
          lead: bi('Ten teams already have a repo. Then the template gets an update.', 'Diez equipos ya tienen su repo. Y la plantilla recibe una actualización.'),
          lanes: [
            {
              name: bi('Without\nmaintenance', 'Sin\nmantenimiento'),
              pace: 'slow',
              steps: [
                { label: bi('Template v2 is published', 'Se publica la plantilla v2') },
                { label: bi('Old repos do not know', 'Los repos viejos no se enteran'), wait: true },
                { label: bi('Each team drifts', 'Cada equipo diverge'), wait: true },
                { label: bi('Nobody knows which version runs', 'Nadie sabe qué versión corre'), wait: true },
              ],
              result: bi('Ten copies, ten rules', 'Diez copias, diez reglas'),
            },
            {
              name: bi('Versioned\ntemplate', 'Plantilla\nversionada'),
              pace: 'fast',
              steps: [
                { label: bi('Template v2 is published', 'Se publica la plantilla v2') },
                { label: bi('A PR opens in each repo', 'Se abre una PR en cada repo') },
                { label: bi('The gate checks it', 'El gate la comprueba') },
              ],
              result: bi('One rule, ten repos', 'Una regla, diez repos'),
            },
          ],
          note: bi(
            'The hard part nobody demos: a template that generates twenty repos and cannot update them is copy-paste with extra steps.\nOptions, in increasing effort: re-run the template with a diff comment, a Renovate-style bot that opens PRs, or a shared package the repos consume. Pick one before the tenth team.\nNone of this is built in the repository: it is the next step, and the slide says so.\nAlso with ten teams: the template that enables an existing repo with a pull request instead of creating a reference one, close the bypass with Azure Policy, move a project from dev to pro, retire a model from the catalog.',
            'Lo difícil que nadie enseña: una plantilla que genera veinte repos y no puede actualizarlos es copiar y pegar con pasos extra.\nOpciones, de menos a más esfuerzo: relanzar la plantilla con un comentario de diff, un bot tipo Renovate que abre PR, o un paquete compartido que consumen los repos. Elige una antes del décimo equipo.\nNada de esto está construido en el repositorio: es el siguiente paso, y la diapositiva lo dice.\nTambién con diez equipos: la plantilla que habilita un repo existente con una pull request en vez de crear uno de referencia, cerrar el bypass con Azure Policy, mover un proyecto de dev a pro, retirar un modelo del catálogo.',
          ),
        },
        {
          id: 'limits',
          layout: 'code',
          title: bi('A renamed field passes the gate', 'Un campo renombrado pasa el gate'),
          lead: bi('due became deadline. Whoever reads due loses every date. The gate is green.', 'due pasó a ser deadline. Quien lee due pierde todas las fechas. El gate está en verde.'),
          code: {
            title: bi('main, with the fixtures edited · exit 0', 'main, con los fixtures editados · exit 0'),
            lines: [
              '$ sed -i \'s/\\"due\\"/\\"deadline\\"/g\' evals/fixtures/*.json',
              '$ make demo',
              'schema_valid           1.000   >= 1.00   PASS',
              'decisions_recall       0.925   >= 0.80   PASS',
              'owner_accuracy         0.975   >= 0.75   PASS',
              'invented_owners            0   <= 0      PASS',
              'GATE: PASS',
            ],
            highlight: [0, 2, 6],
          },
          note: bi(
            'A real run: in a copy of the repo, "due" was renamed to "deadline" in every recorded response. The gate stays green.\nThe escaped quotes are not cosmetic: without them sed matches nothing, the field keeps its name, and the green means nothing. Count the substitutions before you trust the run.\nWhy the gate does not notice: schema_valid checks that the required fields are there and well formed. due is optional, so a missing one is valid. It checks shape, not meaning.\nDetecting this needs a consumer contract test: a different file and a different conversation.\nAlso say: decisions_recall is fuzzy matching, and the fixtures in the repo are synthetic. Your gate is exactly as good as your dataset.',
            'Una ejecución real: en una copia del repo se renombró "due" a "deadline" en todas las respuestas grabadas. El gate sigue en verde.\nLas comillas escapadas no son cosméticas: sin ellas sed no sustituye nada, el campo conserva su nombre y el verde no significa nada. Cuenta las sustituciones antes de fiarte del run.\nPor qué el gate no se entera: schema_valid comprueba que los campos obligatorios estén y estén bien formados. due es opcional, así que si falta es válido. Comprueba forma, no significado.\nDetectarlo exige un test de contrato del consumidor: otro fichero y otra conversación.\nAñade: decisions_recall es coincidencia aproximada y los fixtures del repo son sintéticos. Tu gate es tan bueno como tu dataset.',
          ),
        },
        {
          id: 'closing',
          layout: 'closing',
          title: bi('A form, a gateway and a gate', 'Un formulario, un gateway y un gate'),
          lead: bi(
            'Scalable through a form, governed by a gateway and a gate. Everything else is a decision someone should have written down.',
            'Escalable con un formulario, gobernada con un gateway y un gate. Todo lo demás es una decisión que alguien debería haber dejado escrita.',
          ),
          links: [
            { label: bi('Repository', 'Repositorio'), value: 'github.com/Kerman-Sanjuan/backstage-foundry' },
            { label: bi('Web', 'Web'), value: 'k3rman.com' },
          ],
          byline: bi('Kerman Sanjuan', 'Kerman Sanjuan'),
          role: bi('Cloud Engineer, Plain Concepts', 'Cloud Engineer, Plain Concepts'),
          note: bi(
            'Confirm the repository URL before presenting.\nQuestions go after this slide.',
            'Confirma la URL del repositorio antes de presentar.\nLas preguntas van después de esta diapositiva.',
          ),
        },
      ],
    },
  ],
}
