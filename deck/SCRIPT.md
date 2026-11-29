# Guion · Azure AI Foundry + Backstage

**Sesión:** jueves 3 de diciembre de 2026, 19:00 CET. Azure Cloud Lab + Sevilla DotNet. 60 min.
**Deck:** 36 diapositivas en 8 capítulos (`deck/src/show/talk.ts`). Tres demos en vivo.
**Estado del laboratorio:** 29 de noviembre de 2026, verificado contra Azure y GitHub.

**Tesis:** habilitar IA en un proyecto tiene que costar un formulario, no un ticket. Backstage lo
pide, el AI Gateway lo mide y Foundry lo ejecuta; y el entorno se levanta y se destruye por
pipeline, no a mano.

**Vocabulario, que aquí se juega media charla:**

- El producto es **Azure AI Gateway** (recurso `Microsoft.ApiManagement/aigateways`, api-version
  `2026-11-01`, GA el 17 de noviembre de 2026). **No es API Management.** APIM es la respuesta que
  da todo el mundo y la que no sabe contar por equipo.
- Del gateway se pide una **clave**, no una "suscripción". Lo que era una suscripción en APIM aquí
  es `apiKeys/<nombre>`, y esa clave es el contador del equipo.
- Las políticas son **cuatro**, en JSON, no dos en XML.

---

## Capítulo 1 · intro (4 min)

### `cover` · Azure AI Foundry + Backstage: de los modelos a una plataforma de IA
Quién eres en diez segundos. Gracias a la organización. "Hoy hay pocas diapositivas: tres demos
en Azure y un repositorio." Comprueba en voz alta la hora local de tu sesión antes de decirla.

### `about` · Cloud engineer y arquitecto, Plain Concepts, Bilbao
Diez segundos, no un currículum. La frase que importa: "diseño plataformas y soy quien tiene que
convivir con ellas seis meses después". El contenido sale de k3rman.com/about.

### `example` · Un ejemplo no es una plataforma
Sé generoso con las otras sesiones: la de las 18:00 (From API Platform to AI Gateway) y la de
Entra Agent ID. Este es el contrato de la hora: no repites su deep dive, industrializas lo que
enseñaron. Un ejemplo escala a base de copiar y pegar; copiar y pegar es como acabas con diez
versiones de la misma regla.

### `agenda` · Lo que vamos a ver
Treinta segundos. Di qué partes son en vivo: esa es la promesa. Di que la presentación y el
repositorio son públicos. Y di en voz alta que el gateway se cubrió a las 18:00, para fijar la
expectativa de que no lo repites.

---

## Capítulo 2 · story (7 min)

### `story-section` · El problema
Cambio de sección. Nada más.

### `open-question` · Un equipo nuevo quiere usar IA mañana. ¿Qué tiene que pasar?
Pregúntalo y **espera**. Dirán ticket, clave, cuota, red. Ese es el problema, y la diapositiva
siguiente lo recorre.

### `errand` · El mismo recado, dos caminos
La misma persona, el mismo recado, dos veces. El camino de arriba tiene salas de espera (los
relojes giran); el de abajo es corto. **No digas días ni horas**: no hay nada medido. La longitud
del camino es el argumento.

### `before-after` · El mismo proyecto pide IA
La animación hace el trabajo: los dos carriles a la vez. Tú callas y señalas. Cuando termine, una
frase: "el de arriba no falla por mala voluntad, falla porque cada paso es una persona".

### `three-pieces` · Dos vienen hechas. Una la montas tú.
El marco de la hora: dos piezas son producto (AI Gateway, Foundry) y una es criterio por escrito
(Backstage, y la cuarta, el repositorio que dice qué está permitido). No vendas el gateway ni
Foundry: hoy ya han tenido su sesión. Si preguntan: Backstage es CNCF Incubating, no graduado.

---

## Capítulo 3 · map (5 min)

### `map-section` · El mapa
Primero el mapa, luego cada pieza.

### `architecture` · El gateway está en el centro
Dos flujos. **Aprovisionamiento** (una vez): Backstage crea el repo, la clave del equipo en el
gateway y el proyecto de Foundry. **Ejecución** (siempre): la app llama al gateway con su clave y
el gateway llega a Foundry con su identidad gestionada. Foundry nunca ve al desarrollador.
El gateway es la única pieza que ve al llamante en cada petición; por eso está en el centro.

### `provisioning` · Un formulario aprovisiona cinco cosas
Los cinco pasos, con sus nombres, porque la demo los enseña después:
`fetch:template` > `foundry:ensure-project` > `aigateway:ensure-key` > `publish:github` >
`catalog:register`.

Y aquí va la distinción que ordena la charla: **son dos escalas**. Terraform levanta el entorno
(pipeline, `up` y `down`); el formulario crea equipos dentro de un entorno que ya existe. Si se
mezclan, el que pide un equipo necesita permisos de suscripción.

Las dos acciones son nuestras: 116 líneas la de Foundry, 102 la del gateway. Fallan cerrado.

---

## Capítulo 4 · backstage (10 min)

### `backstage-section` · Backstage
Primera pieza. Tres diapositivas y luego el portal en pantalla.

### `backstage-role` · Backstage: la puerta de entrada
Dos cosas: el catálogo (quién es dueño de qué) y la plantilla (un formulario que crea cosas). Un
formulario, cinco salidas, y dos de ellas pasan por acciones que escribimos.
La caja punteada es lo que **no** hace: cuando el portal es el único sitio donde vive una regla,
esa regla es invisible en una pull request.
Una plantilla es un producto: necesita dueño, versión y una forma de actualizar los repos que
generó. Eso es el día dos.

### `backstage-catalog` · El catálogo es la memoria
La captura es de la demo pública; en vivo se usa el portal propio, en `backstage.k3rman.com`.
Una fila por carga: dueño, sistema y ciclo de vida responden a "¿a quién llamo?".

### `backstage-template` · Cinco campos entran, un repo sale
Cada campo que falta es una decisión que alguien toma en `main` un viernes a las 18:00. El modelo
se elige de la lista aprobada, nunca se escribe. `personal_data` cambia lo que se genera: esa es
la diferencia entre una plantilla y un formulario. Lo que la plantilla **no te deja decidir**
importa más que lo que crea.

### `backstage-actions` · No hay acción de Foundry. La escribes tú.
El módulo de Azure de Backstage publica en Azure DevOps; no hay acción oficial de Foundry. Así que
la escribimos: llama al plano de control con la identidad de la app de plataforma, es idempotente
y nunca devuelve la clave. Decir que la escribimos es más creíble que insinuar que hay un plugin.

### `action-code` · Cuatro reglas, escritas en la acción
El fichero real, 116 líneas, y las cuatro reglas son el comentario de cabecera: son el diseño,
escrito donde está el código. Idempotente, falla cerrado, nunca devuelve una clave, y la cuota no
se pone aquí: dos sitios poniendo un límite son dos respuestas.

Añadido del 29 de noviembre, si hay tiempo (20 s): el paso del proyecto **espera** a que Azure
termine. La primera vez tarda minutos y ARM puede contestar 504 mientras sigue trabajando; la
acción sondea el estado hasta que acaba. "Una petición que falla y una cosa que no se ha creado
son dos cosas distintas."

---

## Capítulo 5 · gateway (9 min)

### `gateway-section` · AI Gateway
Dilo: esto no es el deep dive de las 18:00. Dos diapositivas: lo que la plataforma garantiza por
equipo y la política como contrato.

### `gateway-map` · El gateway ve quién llama
Noventa segundos, ni uno más. Dentro pasan cuatro cosas: el llamante se presenta con una clave, el
límite se cuenta por llamante, el gateway llega a Foundry con su identidad, y Monitoring apunta
las llamadas a esa clave. Al pasarse: 429 con `Retry-After`, y el backend no se llega a llamar.
La clave **identifica**, no autoriza: abre todo lo publicado en el gateway. Los permisos por
modelo son de Entra ID.

### `gateway-policy` · La política es código
Una respuesta de 200 tokens y un resumen de 30.000 son una petición cada uno: un límite en
peticiones no limita nada.

Las cuatro políticas reales (`platform/policies/ai-gateway-policies.json`):

| política | límite | contador |
|---|---|---|
| `tokenLimit` | 20.000 tokens/min | `counterKey: ["identity"]` |
| `requestRateLimit` | 120 peticiones/min | `counterKey: ["identity"]` |
| `costLimit` | 25 USD/mes | `counterKey: ["identity"]` |
| `costLimit` | 5 USD/mes | `counterKey: []`, compartido |

Tres ideas: un contador **por llamante** (el límite y el gasto son del equipo, no del gateway), un
contador **compartido** (la valla por la que nadie pasa) y **el mes es dinero, no peticiones**.
Y esto no es una preferencia: la API acepta `costLimit` con `month`, pero `requestRateLimit` solo
acepta `minute`, `hour`, `day` o una duración ISO con ventana máxima de 300 segundos. Un cupo
mensual de peticiones no se puede escribir, así que las peticiones son un ritmo y la garantía
mensual es el techo de coste. El de coste es una estimación: peticiones concurrentes pueden
pasarse.

---

## Capítulo 6 · foundry (6 min)

### `foundry-section` · Foundry
Tercera pieza. Recurso para el gobierno, proyecto para el desarrollo.

### `foundry-map` · Foundry: recurso y proyectos
Tres fronteras: el recurso gobierna (red, cifrado, despliegues, cuota) y es de plataforma; el
proyecto desarrolla (agentes, datasets, evaluaciones) y es uno por equipo y entorno; el
repositorio responde (Foundry no sabe quién responde por una carga, Backstage sí). Confundir
recurso y proyecto es el error caro.

### `foundry-terraform` · La frontera, en Terraform
Esto **sí se aplica**: se levanta y se destruye desde la pipeline, contra una suscripción. Sin
claves locales (`local_auth_enabled = false`), con identidad propia del proyecto y con el flag que
nadie encuentra: `project_management_enabled = true`. Sin él, Azure contesta que no puedes crear
proyectos en esa cuenta.
Fíjate en lo que **no** está: no hay límite de tokens por equipo. La cuota del despliegue es un
techo; el reparto por llamante es una política del gateway.
Y la anécdota de 20 segundos que merece la pena: Azure no borra la cuenta mientras tenga proyectos
dentro, y esos proyectos los crea el formulario, no Terraform. El `down` los vacía primero.

---

## Capítulo 7 · demos (15 min)

### `demos-section` · Demos
Abre todas las pestañas antes de la sesión. Nada se construye en el escenario.
Pestañas: Backstage (`backstage.k3rman.com/create`), portal de Azure (proyecto), Monitoring del
gateway, la PR roja, y el run del workflow por si hay que enseñar el estado.

### `demo-1` · El formulario aprovisiona al equipo (6 min)
Los cinco campos, y luego los cinco pasos en verde, uno a uno. Al final, tres cosas juntas: el
proyecto en el portal, la clave en el gateway con su fecha de caducidad y el repo en GitHub ya
registrado en el catálogo.

Estado verificado el 29 de noviembre: la plantilla completa los cinco pasos de verdad. Creó
proyecto, clave, repositorio y entrada en el catálogo. El token de GitHub ya lleva scope
`workflow` (el esqueleto trae un workflow; sin el scope el repo se crea vacío).
**Si el paso del proyecto tarda, dilo**: la primera vez Azure tarda minutos.
Si falla: la grabación del run `ai-verify-06` y se pasa a la demo 2.

### `demo-2` · El contador que dejó el formulario (4 min)
Noventa segundos de llamada: 200 con la clave que acaba de crear el formulario. Luego, por encima
del techo: 429 con `Retry-After`, y el otro equipo no se entera. Se cierra en Monitoring: llamadas
y coste **por clave**.
Lee en voz alta el nombre de la clave y luego el equipo en el catálogo: coinciden, y ese es todo el
argumento.
Sin cabeceras de tokens: esas eran de API Management. En AI Gateway los contadores se leen en
Monitoring y en métricas.
Si vamos tarde, esta es la primera demo que se cae.

### `gate` · El gate cabe en ocho líneas
Cuatro métricas deterministas. Sin juez LLM en el merge: un check requerido tiene que ser
reproducible. `invented_owners` es un conteo con umbral cero, porque una media sobre veinte casos
esconde un nombre inventado. La latencia y el coste se reportan, no bloquean.

### `gate-fail` · Un prompt más barato, y el gate dice que no
Salida real de `demo/gate-fails`: `decisions_recall 0.625 < 0.80`, `owner_accuracy 0.925`,
`invented_owners 3 > 0`. Los fixtures son sintéticos: demuestran que el gate funciona, no que un
modelo funcione. Dilo.

### `pr-gate` · La pull request real
La PR número 1 del repositorio, abierta y en rojo, pública. La descripción dice lo que escribiría
una persona ("un prompt más barato, 40% menos de tokens"); al gate no le importa la intención. La
protección de rama es lo que hace que el gate obligue.

### `demo-3` · Una pull request que no puede mergearse (2 min)
`mergeable: true`, `mergeStateStatus: blocked`. Es la demo que sostiene la charla y **no necesita
que Azure esté arriba**. La frase que cierra: un check que avisa no es un check, es un comentario
con mejor formato. Si falta tiempo: quita la demo 1 y quédate con esta.

---

## Capítulo 8 · after (4 min)

### `after-section` · Día dos
Lo que pasa después de la demo, cuando hay diez equipos.

### `lineage` · Linaje es trazabilidad
No es linaje de datos. Dos preguntas, dos sitios: por qué esta respuesta es mala (trazas de
Foundry) y cuánto gasta el equipo X (gateway). Un dashboard para las dos es un dashboard que nadie
usa.

### `after` · Día dos: la plantilla cambia
Lo difícil que nadie enseña: una plantilla que genera veinte repos y no puede actualizarlos es
copiar y pegar con pasos extra. Tres opciones, de menos a más esfuerzo: relanzar con un diff, un
bot tipo Renovate que abra PR, o un paquete compartido. Elige una antes del décimo equipo.
Nada de esto está construido: es el siguiente paso, y la diapositiva lo dice.
También es día dos: cerrar el bypass con Azure Policy, mover un proyecto de dev a pro, retirar un
modelo del catálogo.

### `limits` · Un campo renombrado pasa el gate
Ejecución real: se renombró `due` a `deadline` en todas las respuestas grabadas y el gate siguió en
verde, porque `schema_valid` comprueba forma, no significado, y `due` es opcional. Las comillas
escapadas de la demo no son cosméticas: sin ellas la sustitución no ocurre y el verde no significa
nada. Un gate es tan bueno como su dataset.

### `closing` · Un formulario, un gateway y un gate
Confirma la URL del repositorio antes de presentar. Preguntas después de esta diapositiva.

---

## Chuleta

**URLs y nombres**

- Portal: `https://backstage.k3rman.com` (guest; el botón dice `Enter`)
- Plantilla: `/create/templates/default/ai-agent`
- Repo de la charla: `github.com/Kerman-Sanjuan/backstage-foundry`
- PR roja: `github.com/Kerman-Sanjuan/backstage-foundry/pull/1`
- Gateway `gw-ksm-aigw-we-01` en `rg-ksm-acl-aigw-we-01`, región `westeurope`
- Cuenta Foundry `aifnd-ksm-aigw-we-01`, sufijo `ksm-aigw-we-01`

**Antes de salir al escenario**

```bash
gh workflow run demo-azure.yml --ref main -f action=up -f alert_email=kerman.sanjuan@plainconcepts.com
gh workflow run demo-azure.yml --ref main -f action=status
```

- El `up` tarda entre 3 y 8 minutos. Lánzalo con margen.
- Si el `up` falla con `FlagMustBeSetForRestore`, la cuenta está en la papelera: el workflow
  intenta purgarla; si la identidad no tiene el permiso de purga, se purga en el portal (Azure AI
  services, Manage deleted resources).
- La clave del equipo de demo caduca sola: la fecha va en `properties.expirationDate`.

**Tres cosas que no se dicen**

1. "APIM". Es Azure AI Gateway, y es otro recurso.
2. "La suscripción del gateway". Es una clave (`apiKeys`).
3. "Nunca se ha probado". El 29 de noviembre se probó de punta a punta: proyecto, clave y repo.
   Lo que sigue sin probarse en vivo es la demo 2 con los límites al rojo y el día dos.

**Si algo se cae, en este orden:** demo 2, luego demo 1, luego nada. La demo 3 es intocable: no
depende de Azure y es la que sostiene la tesis.

---

## Apéndice · decisiones que llevaron hasta aquí

Referencia corta; el detalle está en el historial de git.

- **Gateway:** Azure AI Gateway, no APIM (29-nov). Gratis hasta el 1-ene-2027 para la demo.
- **Políticas:** cuatro, en JSON. `counterKey: ["identity"]` da contador por llamante; `[]` da el
  techo compartido. `period` se valida por tipo de política y `renewal-period` no pasa de 300 s.
- **Workspace:** solo admite `PATCH`, así que las políticas viven en un `locals`, se publican como
  output y el pipeline las aplica con `az rest`.
- **Modelo:** necesita `endpoints` (mapeo `v1/chat/completions` a `/openai/v1/chat/completions`);
  sin él la URL publicada da 404. O `endpoints` o `supportedEndpoints`, nunca los dos.
- **Identidad:** la pipeline entra con OIDC federado, sin secretos de cliente. El portal pide el
  token con client credentials desde un secreto en KSOPS, porque en k3s no hay managed identity.
- **Ciclo de vida:** `up` y `down` por workflow. El resource group es del operador: Terraform lo
  vacía, no lo borra.

## Pendiente

- Rotar el client secret del portal: se pegó en un chat, así que está comprometido.
- Permiso de purga a nivel de suscripción (rol `read` y `purge`) para que `up` sea autónomo tras un
  `down`. Sin él, se purga a mano en el portal.
- Probar la demo 2 de verdad: 429 al pasarse del techo y lectura del coste por clave en Monitoring.
- Grabar 40 a 60 segundos de respaldo por demo: la sesión es online.
- Revisar el catálogo de modelos antes de la charla: la lista de la plantilla tiene meses.
- Contrastar el carril "antes" de `before-after` con tu experiencia real.
