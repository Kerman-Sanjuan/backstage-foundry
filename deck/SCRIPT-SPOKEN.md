# Guion para decir · Azure AI Foundry + Backstage

**Sesión:** viernes 4 de diciembre de 2026, 17:00 CET (Azure Cloud Lab + Sevilla DotNet). 60 min.
**Deck:** 36 diapositivas, 8 capítulos, 3 demos en vivo.
**Base:** `backstage-foundry/deck/src/show/talk.ts` (estado verificado el 29 de noviembre de 2026).

> **Números de diapositiva:** son la posición en el deck actual (36 slides, orden verificado contra `talk.ts`). Dos huecos que son reales y hay que decidir antes de presentar:
>
> - **6 slides no tienen bloque hablado**: `pilot`, `adoption`, `thesis`, `template-updates`, `gateway-limit`, `enablement`.
> - **5 bloques hablan de slides que ya no existen**: `foundry-terraform`, `after-section`, `lineage`, `after`, `limits`. El texto está; la diapositiva, no.
>
> Vienen de la reescritura del deck del 3 de diciembre a las 20:55, no de la demo 2. La slide
> «el gate cabe en ocho líneas» se retiró el 3 de diciembre: su argumento vive ahora en la salida del gate.

---

## Cómo usar esto

- Esto es lo que **dices**, no lo que recuerdas. Está escrito para leerse en voz alta y ensayarse en voz alta.
- Lo que va *[entre corchetes y en cursiva]* **no se dice**: es una acotación para ti.
- La hora de cada bloque es el **reloj de referencia**, calculada contando tus palabras. Si a las 17:22 estás en la slide 21, vas bien. Si a mitad de Backstage vas tres minutos por detrás, aplica la lista de recortes del final.
- Medido en voz alta a ritmo normal: **36,7 minutos de palabras** y unos **12 de demo y pausas**. La charla cierra a las 17:48; los doce minutos que quedan son para preguntas y para lo que se desvíe. Si lo llenas entero, vas a ir corriendo.
- Antes de presentar: releer la **chuleta** del final. Está pensada para los diez minutos previos, no para estudiársela.

**Tesis, por si alguien pregunta:** habilitar IA en un proyecto tiene que costar un formulario, no un ticket.

---

## Capítulo 1 · Intro · 17:00 → 17:03 (4 min)

### 1/36 · `cover` — 17:00 · 0:45

Buenas tardes. Soy Kerman Sanjuan, cloud engineer en Plain Concepts, en Bilbao.

Gracias a Azure Cloud Lab y a Sevilla DotNet por dejarme esta hora, y gracias a vosotros por estar aquí.

Un aviso para que sepáis qué vais a ver: hoy hay pocas diapositivas. Hay tres demos en Azure y un repositorio. Todo lo que enseñe está publicado, así que si algo se rompe en directo tenéis el enlace al final y os lo podéis llevar a casa.

*[Si hay gente de fuera de CET, una línea: «y para quien esté lejos: son las diez en Ciudad de México, las once en Lima, la una en Buenos Aires y Santiago».]*

### 2/36 · `about` — 17:00 · 0:35

En diez segundos: llevo unos años haciendo plataformas en Azure, terraform, pipelines, identidad, y ahora también los agentes que acaban operándolas.

La frase con la que me quedo es esta: diseño plataformas y luego soy quien tiene que convivir con ellas seis meses después. Casi todo lo que voy a contar hoy lo he aprendido por haber sido el que recibe la llamada, no por haber leído el anuncio del producto.

### 5/36 · `example` — 17:01 · 1:35

Antes de entrar, quiero ser generoso con las otras sesiones de hoy, porque me habéis dado la hora de después.

A las seis ha habido una sesión sobre cómo pasar de API Management a AI Gateway. Y antes, una sobre Entra Agent ID. Si os habéis quedado con ganas de ver el gateway por dentro, esa es vuestra sesión, no esta.

Porque lo que ya habéis visto hoy es esto: *[señala la columna izquierda]* un gateway que cuenta tokens por llamante, un agente que llama a un modelo y una demo que funciona en una suscripción. Todo eso es verdad, y funciona.

Lo que necesita un sitio con treinta equipos es otra cosa. Alguien que responda por cada carga. Un contador por equipo, antes de que llegue la factura. Y algo que frene la copia mala.

La diferencia entre una demo y una plataforma es lo que pasa la segunda vez.

Y un ejemplo escala a base de copiar y pegar. Copiar y pegar es exactamente cómo acabas con diez versiones de la misma regla, ninguna escrita, y todas en producción. Esta hora va de la segunda vez.

### 7/36 · `agenda` — 17:02 · 0:40

Siete partes. Dos son en vivo: las demos. Esa es la promesa de la hora, dos demos sin diapositivas en medio.

El problema, el mapa, Backstage, el gateway, Foundry, las demos y el día dos.

Dos cosas y arrancamos. Una: la presentación es pública y el repositorio también, con todo lo que voy a enseñar dentro. Dos: el gateway lo habéis tenido a las seis, así que yo aquí solo digo quién paga y cuánto. Si queréis las tripas, la sesión anterior.

---

## Capítulo 2 · El problema · 17:03 → 17:09 (6 min)

### 8/36 · `story-section` — 17:03 · 0:10

Primero el problema. Y os aviso: no es un problema de modelos.

### 9/36 · `open-question` — 17:03 · 1:30

Un equipo nuevo quiere usar IA mañana. No un equipo de plataforma: tres personas y una idea. ¿Qué tiene que pasar para que mañana pueda?

*[Silencio de verdad. Cuenta hasta cinco. Deja que alguien conteste.]*

Ticket. Clave. Cuota. Red. Todos tenéis razón, y ahí está el problema: son cuatro respuestas correctas y ninguna es de la misma persona.

Y cuando te toca a ti pedirlas, lo que estás haciendo no es inteligencia artificial. Estás haciendo logística. Con suerte.

### 10/36 · `errand` — 17:05 · 1:35

Esto es la misma persona haciendo el mismo recado dos veces.

Arriba, sin plataforma: abre un ticket, espera el recurso, espera la cuota, la clave le llega por chat, alguien le abre la red, y al final queda una pregunta que nadie contesta: ¿quién gasta?

Fijaos en los relojes. No están girando por decoración: esperar no es un paso del proceso, es *el* paso.

Abajo, con autoservicio: rellena un formulario, salen el repo, el gateway y el proyecto. Cuatro paradas y está listo.

Y aquí quiero ser honesto con vosotros: no he medido días ni horas, y no os voy a dar un número inventado. Lo que importa no es cuánto tarda, es la forma del camino. El de arriba no falla por mala voluntad: falla porque cada paso es una persona a la que hay que convencer y esperar. En el de abajo no hay nadie a quien convencer.

### 11/36 · `before-after` — 17:06 · 1:50

Y esto es lo mismo, pero con el proyecto de verdad.

*[Deja correr la animación. No hables encima.]*

El carril de arriba: ticket, esperar el recurso de Foundry, esperar la cuota del modelo, la clave por chat, la red abierta a mano, y nadie sabe quién gasta. Y llega a producción. Funciona. Simplemente no tiene dueño.

El de abajo: relleno el formulario, salen las tres cosas a la vez, y cada pull request pasa por un gate. En marcha, con dueño y con contador.

Los dos funcionan. Solo uno aguanta cuando hay diez equipos.

### 12/36 · `three-pieces` — 17:08 · 0:50

Y así se reparte la hora. Dos piezas vienen hechas, una la montas tú.

El gateway mide: es un servicio gestionado que configuras, no software que operas. Foundry ejecuta: modelos, proyectos, trazas y evaluaciones, con gobierno de serie. Esas dos son producto, y hoy ya han tenido su sesión.

Backstage pide: el formulario, el catálogo y quién responde por qué. Eso es trabajo tuyo, porque tus reglas no te las vende nadie.

Y hay una cuarta pieza que no está en la diapositiva: el repositorio. Porque el portal te dice qué existe, pero el repo te dice qué está permitido. Esa también es tuya. *[Backstage es CNCF Incubating, no graduado; si alguien lo saca, que lo saque él.]*

---

## Capítulo 3 · El mapa · 17:09 → 17:12 (3 min)

### 13/36 · `map-section` — 17:09 · 0:10

El mapa. Tres piezas y dos flujos. Y después una diapositiva por pieza, sin tutoriales de instalación.

### 14/36 · `architecture` — 17:09 · 1:35

Naranja pasa una vez. Azul pasa en cada petición. Si os lleváis una frase de la charla, que sea esa.

Aprovisionamiento, en naranja: un equipo entra en Backstage, rellena un formulario, y Backstage crea tres cosas: el repositorio en GitHub, una clave propia de ese equipo en el gateway y un proyecto en Foundry. Pasa una vez, el día que el equipo empieza.

Ejecución, en azul: la aplicación del equipo llama al gateway con su token. Y el gateway llega a Foundry con su propia identidad gestionada. Foundry nunca ve al desarrollador. Solo ve al gateway.

Por eso el gateway está en el centro: es la única pieza que ve quién llama en cada petición. Quítalo y te quedas sin nadie que sepa quién gastó. Y sin nadie que pueda decir que no.

Y fijaos en la cuarta caja, la que no es infraestructura: el repositorio con su check requerido. Es la única que sigue funcionando cuando Azure está caído, y casi toda la segunda mitad de la hora va de ella.

### 15/36 · `provisioning` — 17:11 · 1:40

Un formulario, cinco pasos, y os doy los nombres reales porque luego la demo los enseña uno a uno.

`fetch:template` pinta el esqueleto. `foundry:ensure-project` crea el proyecto en Foundry. `aigateway:ensure-key` le da al equipo su clave en el gateway. `publish:github` empuja el repositorio. Y `catalog:register` lo mete en el catálogo, con dueño y con dependencias.

Los dos del medio son nuestros. No hay plugin oficial: 116 líneas la de Foundry, 102 la del gateway.

Y todos fallan cerrado. Si uno falla, no se crea el repo. Un repositorio sin proyecto es un repositorio cuya infraestructura no se va a poder desplegar, y prefiero un error delante del equipo a una carpeta bonita que no arranca.

Ahora la distinción que ordena toda la hora, y que si me la salto os vais con la idea equivocada: **son dos escalas**. Terraform levanta el entorno, la suscripción, los recursos, y lo destruye. Eso es la pipeline. El formulario crea equipos *dentro* de un entorno que ya existe. Si las mezclas, el que pide un equipo necesita permisos de suscripción, que es exactamente lo que querías evitar.

Y por eso el formulario no pide ni suscripción ni región: ya están decididas por el entorno. El equipo elige su nombre, su dueño y su modelo. Todo lo demás no es suyo.

---

## Capítulo 4 · Backstage · 17:12 → 17:19 (7 min)

### 16/36 · `backstage-section` — 17:12 · 0:10

Primera pieza: Backstage. Tres diapositivas y luego el portal de verdad, en pantalla.

### 17/36 · `backstage-role` — 17:13 · 1:10

Backstage hace dos cosas aquí, y solo dos. Catálogo, que es saber quién es dueño de qué. Y plantilla, que es un formulario que crea cosas.

Cinco campos entran, cuatro salidas: el repositorio, el proyecto de Foundry, la clave del gateway y la entrada de catálogo. Dos de esas salidas pasan por acciones que escribimos nosotros.

La caja punteada es lo que no hace, y a mí me interesa más que lo que hace: no despliega y no evalúa. Y hay una razón de fondo. Cuando el portal es el único sitio donde vive una regla, esa regla es invisible en una pull request. Si solo existe en una pantalla, no la puedes revisar. Y lo que no se revisa, se degrada.

Una cosa más, que es el día dos: una plantilla es un producto. Necesita dueño, versión y una forma de actualizar los repos que generó. Volvemos a eso al final.

### 18/36 · `backstage-catalog` — 17:14 · 0:50

Esto es el catálogo. La captura es de la demo pública de Backstage; en vivo voy a usar el mío, en backstage punto k3rman punto com, pero es la misma idea.

Una fila por carga. Y tres columnas que responden a la única pregunta que importa cuando algo se rompe a las tres de la mañana: ¿a quién llamo?

Dueño, sistema y ciclo de vida. Si el ciclo dice experimental, ya sabes cuánto te puedes fiar. Si dice production, ya sabes lo que estás tocando.

Y el botón Create de arriba es la puerta al formulario. Todo lo que viene ahora sale de pulsar ese botón.

### 19/36 · `backstage-template` — 17:15 · 1:45

Los cinco campos. Y quiero defender cada uno, porque cada campo que falta es una decisión que alguien va a tomar en main un viernes a las seis de la tarde.

`name`, obvio. `owner`: sin dueño no hay a quién llamar. `model`: se elige de una lista aprobada, nunca se escribe; el día que se escribe, alguien te despliega el modelo que vio en una red social. `tpm`: la cuota, que existe antes de la primera factura.

Y el quinto, `personal_data`. Es el que cambia lo que se genera: si lo marcas, el repo nace con la política de retención y con el paso de redacción. Esa es la diferencia entre una plantilla y un formulario. El formulario recoge datos; la plantilla decide consecuencias.

Y si no lo marcas, no se genera el paso de redacción. Eso no es un defecto de la plantilla: es una decisión que alguien toma al pulsar el formulario, y por eso está a la vista y no escondida.

Del otro lado salen cinco cosas: el agente con su prompt, las evaluaciones con su dataset y su gate, la infraestructura con proyecto y cuota, el check en `.github` y el `catalog-info.yaml`.

Y lo que la plantilla **no** te deja decidir importa más que lo que crea. Si no puedes elegir el modelo, no hay sorpresa en la factura.

### 20/36 · `backstage-actions` — 17:16 · 1:05

Y aquí está la parte incómoda: no hay acción de Foundry en Backstage. No existe.

El módulo de Azure de Backstage publica en Azure DevOps. Busca «foundry» en la lista de acciones: no hay nada.

Así que la escribimos. Son dos ficheros: `foundry-project.ts`, 116 líneas, y `aigateway-key.ts`, 102. La de Foundry llama al plano de control con la identidad de la aplicación de plataforma.

Decir que la escribimos es más creíble que insinuar que hay un plugin. Y es la parte que de verdad se toca en una plataforma interna: casi todo este trabajo es escribir la acción que falta y hacerla aburrida, idempotente y sin sorpresas.

La del gateway sigue el mismo patrón: si la clave ya existe, la devuelve; si no, la crea con fecha de caducidad. Dos acciones, una forma. Lo que cambia es la API que hay detrás.

### 21/36 · `action-code` — 17:17 · 1:35

Este es el fichero real, en GitHub. Y fijaos en dónde están las reglas: en el comentario de la cabecera, no en un README aparte. El diseño está escrito donde está el código, o no está.

Idempotente: lanza la plantilla dos veces y sigue habiendo un proyecto, no dos.

Falla cerrado: sin proyecto no hay repositorio.

Nunca devuelve una clave: el valor no sale de Azure, y el pipeline entra con OIDC federado, sin secretos guardados.

Y la cuarta: aquí no hay límite de tokens. Eso es la política del gateway. Poner una cuota en dos sitios es exactamente cómo se consiguen dos respuestas distintas a la misma pregunta.

Y si te preguntas por qué una acción y no un script en la pipeline del equipo: porque el equipo todavía no tiene pipeline. El día que la tenga, la acción ya hizo su trabajo; el script llegaría tarde.

*[Si hay tiempo, 20 segundos:]* Y una que aprendí a base de tortas: el paso del proyecto espera a que Azure termine. La primera vez tarda minutos, y ARM puede contestar 504 mientras sigue trabajando. Una petición que falla y una cosa que no se ha creado son dos cosas distintas, así que la acción sondea el estado hasta que acaba.

---

## Capítulo 5 · AI Gateway · 17:19 → 17:26 (7 min)

### 23/36 · `gateway-section` — 17:19 · 0:20

Segunda pieza: el AI Gateway. Y lo digo antes de que lo preguntéis: esto no es el deep dive de las seis. Dos diapositivas. Lo que la plataforma tiene que garantizar por equipo, y la política como contrato. Si queréis las tripas, esa sesión.

### 24/36 · `gateway-map` — 17:19 · 2:15

Esto es lo que hace en la plataforma. Cuatro cosas.

Una: el llamante se presenta, con una clave o con un token de Entra. Dos: el límite de tokens se cuenta por llamante. Tres: al pasarse, 429 con `Retry-After`, y el backend no se llega a llamar; no es que el modelo se niegue, es que la petición nunca llega. Cuatro: el gateway llega a Foundry con su propia identidad, y la telemetría lleva el nombre de esa clave.

Y una quinta que no se ve en el dibujo: el equipo no pide una versión del modelo, pide un alias. Llama a `chat`, y la plataforma cambia lo que hay detrás sin tocar veinte repositorios. Cuando llegue el modelo siguiente, ese cambio es mío, no de cada equipo.

Dos matices que casi todo el mundo se salta.

El primero: la clave identifica, no autoriza. Una clave abre todo lo que esté publicado en el gateway. Los permisos por modelo son de Entra ID, no de la clave. Si alguien te vende la clave como control de acceso, está vendiendo la mitad.

El segundo: el equipo C de la diapositiva. Tiene una clave del endpoint del modelo y se salta el gateway entero. Y eso no lo cierra el gateway: lo cierra Foundry con autenticación local desactivada, RBAC y una Azure Policy contra despliegues directos. Eso es gobierno, no una función del producto.

Y una advertencia de talla: para un solo equipo, con las cuotas de Foundry vas sobrado. El gateway se justifica cuando varios equipos comparten capacidad y alguien tiene que repartirla. No antes.

### 25/36 · `gateway-policy` — 17:22 · 4:05

Y aquí está la parte que quiero que os llevéis escrita: la política es código.

Primero, la razón por la que se cuenta en tokens y no en peticiones. Una respuesta de doscientos tokens y un resumen de treinta mil son una petición cada uno. Un límite en peticiones no limita nada: limita cuántas veces llamas, no cuánto gastas.

Estas son las cuatro políticas reales del repositorio, y las he pegado tal cual están en el fichero. Se aplican juntas, y el orden importa: primero el ritmo, después los tokens del minuto y luego el dinero. Si una te para, la siguiente ya no se evalúa.

`tokenLimit`, veinte mil tokens por minuto, con contador por identidad.

`requestRateLimit`, ciento veinte peticiones por minuto, también por identidad.

`costLimit`, veinticinco dólares al mes, por identidad.

Y `costLimit` otra vez, cinco dólares al mes, con el contador vacío: ese es el compartido.

Tres ideas detrás de esas cuatro.

Una: un contador **por llamante**. El límite y el gasto son del equipo, no del gateway. Si un equipo se pasa, se pasa él; los demás ni se enteran.

Dos: un contador **compartido**. Cinco dólares al mes para todo el gateway. Eso no es un límite de equipo, es la valla por la que nadie pasa: la red de seguridad de la factura.

Tres: **el mes es dinero, no peticiones**.

Y esto no es una preferencia mía, es lo que acepta la API. `costLimit` acepta `month`. `requestRateLimit` solo acepta minuto, hora, día o una duración ISO, y su ventana no puede pasar de trescientos segundos.

Traducido: un cupo mensual de peticiones no se puede escribir. No existe. Así que la política de peticiones es un ritmo, que evita el machaque, y la garantía mensual es el techo de coste.

Y hay una discusión que sale siempre: ¿por qué no una cuota por proyecto en Foundry y ya está? Porque la cuota de Foundry es del recurso, no del equipo. Para un equipo va sobrada; el día que cinco comparten el mismo despliegue, se la come el primero que llegue. Repartirla exige alguien que vea al llamante, y ese es el gateway.

Dos cosas más, y las dos son honestas.

La clave es sobre lo que se cuenta, así que su nombre viaja con el informe de coste y con la telemetría. Nombrar bien una clave no es cosmética: es lo que hace que el informe se pueda leer.

Y el límite de coste es una estimación. Peticiones concurrentes pueden pasarse del techo antes de que el contador reaccione. Es una valla, no un contable. Si necesitas exactitud al céntimo, esto no es lo que buscas; si necesitas que nadie se lleve la factura por delante, sí.

Y cuando un equipo se pasa, su aplicación no se cae: recibe un 429 y el SDK reintenta. Lo que no ocurre es que la factura siga subiendo mientras alguien discute. Al día siguiente, la conversación deja de ser «¿me das más cuota?» y pasa a ser «¿por qué estás gastando esto?». Es otra conversación, y es mejor.

*[Si alguien pregunta por las cabeceras de tokens: no hay. Esas eran de API Management. En AI Gateway el contador lo aplica el gateway, y no hay cabeceras que leer.]*

---

## Capítulo 6 · Foundry · 17:26 → 17:29 (4 min)

### 27/36 · `foundry-section` — 17:26 · 0:10

Tercera pieza: Foundry. Y aquí hay una confusión que cuesta dinero: recurso no es proyecto.

### 28/36 · `foundry-map` — 17:26 · 1:10

Tres fronteras, y cada una responde a una pregunta.

El **recurso** gobierna. Red, cifrado, despliegues de modelos, cuota. Es del equipo de plataforma, y el equipo de negocio no lo toca.

El **proyecto** desarrolla. Agentes, datasets, evaluaciones. Uno por equipo y por entorno.

Y el **repositorio** responde. Foundry no sabe quién responde por una carga; Backstage sí.

Confundir recurso y proyecto es el error caro, y va en dos direcciones. Un proyecto compartido por cinco equipos sin dueño de la cuota: el primero que despliegue deja a los demás sin tokens. O un recurso por equipo, cada uno con su red y su identidad: ahora tienes veinte fronteras que nadie audita. Ninguna de las dos se arregla después.

Y una consecuencia práctica: cuando un equipo se va, borras su proyecto y su repositorio. El recurso se queda, porque no es suyo. Dar de baja un equipo no debería ser una operación de plataforma.

### — · `foundry-terraform` **· ya no está en el deck** — 17:27 · 2:25

Y esto se aplica de verdad. No es un ejemplo de diapositiva: se levanta y se borra desde la pipeline, contra una suscripción.

Tres cosas que quiero que veáis en el código, y una que quiero que no veáis.

Sin claves locales: `local_auth_enabled` a falso. Es decir, nadie llama al modelo con una clave guardada en un fichero.

Con identidad propia del proyecto, para que el gateway pueda entrar sin que nadie tenga un secreto en una variable de entorno.

Y el flag que nadie encuentra: `project_management_enabled`, a verdadero. Sin él, Azure te contesta que no puedes crear proyectos en esa cuenta, y el mensaje no dice por qué. Perdí una tarde con eso.

Y ahora lo que **no** está: no hay límite de tokens por equipo. La cuota del despliegue es un techo técnico; el reparto por llamante es una política del gateway. Si metes el reparto aquí, lo metes donde no se puede cambiar sin un apply.

Dos cosas del ciclo de vida, y cierro el capítulo.

El resource group es del operador. Terraform lo vacía, no lo borra. Un `apply` que pueda borrar un grupo de recursos entero es un `apply` que algún día borra el grupo equivocado.

Y la anécdota de veinte segundos que merece la pena: Azure no te deja borrar la cuenta de Foundry mientras tenga proyectos dentro. Y esos proyectos los crea el formulario, no Terraform, así que no están en el estado. El `down` los vacía primero, uno a uno, y después se lleva la cuenta. Lo cuento porque es el ejemplo perfecto de lo que pasa cuando dos herramientas comparten un recurso: alguien tiene que saber qué hay dentro.

Y el ciclo completo vive en un workflow con dos botones, `up` y `down`. No hay un `terraform apply` en directo delante de vosotros, y no es timidez: un apply de ocho minutos no es una demo, es una espera.

---

## Capítulo 7 · Demos · 17:29 → 17:43 (14 min)

*[Antes de la sesión: todas las pestañas abiertas y la plantilla lanzada una vez diez minutos antes. Un Backstage en frío es lento, y el portal puede servir la versión anterior de la plantilla durante un minuto después de un despliegue.]*

### 29/36 · `demos-section` — 17:29 · 0:15

Y ahora las demos. Todo funcionando, nada de diapositivas.

Tres pestañas: el portal en backstage punto k3rman punto com, el portal de Azure y GitHub con la pull request. Nada se construye en el escenario.

### 31/36 · `demo-1` — 17:30 · 4:50

*[Pestaña 1: Backstage → Create.]*

Demo uno: el formulario aprovisiona al equipo.

Cinco campos entran. Mirad lo que aparece en Azure.

*[Paso 1: Create y luego «AI agent from the golden path».]*

Aquí empieza el golden path. Nombre del agente, dueño, modelo de la lista, tokens por minuto y si va a tratar datos personales.

*[Paso 2: rellenar los cinco campos y lanzar.]*

Y ahora los pasos, en orden, mientras corren. Esqueleto. Proyecto en Foundry. Clave en el gateway. Repositorio. Y catálogo.

Si el paso del proyecto se queda un rato: la primera vez Azure tarda minutos, y no está colgado. Lo estoy mirando.

Fijaos en el orden: el repositorio no se publica hasta que el proyecto existe, y la entrada del catálogo no se crea hasta que hay repositorio. Ese orden es el argumento, no la estética.

*[Paso 3: portal de Azure, el proyecto nuevo dentro del recurso.]*

Aquí está, dentro del recurso que ya existía. El equipo no ha creado ninguna cuenta ni ha tocado la red.

*[Paso 4: AI Gateway, la clave.]*

Y esta es su clave. Con fecha de caducidad, porque una clave eterna es una clave que nadie rota.

*[Paso 5: GitHub, el repo.]*

Y el repositorio, con rama protegida y con el check ya requerido. El equipo no tiene que acordarse de protegerla: nace protegida.

Y el catálogo ya sabe quién es el dueño, porque el dueño era un campo del formulario. No hay que ir a buscarlo después.

Cuatro cosas, y ninguna la ha pedido un humano. Eso es todo.

Y lo que es real y lo que no: esto toca Backstage, GitHub y Azure de verdad. Es la demo que puede fallar, y si falla os lo digo en el momento.

### 32/36 · `demo-2-model` — 17:35 · 3:45

Y ahora la pregunta que suele venir después: ¿y si el caso de uso necesita un modelo que nadie ha publicado? Embeddings, por ejemplo, para buscar dentro de las transcripciones.

*[Pestaña Backstage, Create.]*

Este es el segundo formulario, y hace una cosa distinta al primero. El primero le da a un equipo su sitio. Este le da a la plataforma su capacidad.

La regla, y es la frase que quiero que os llevéis de esta demo: un proyecto consume capacidad, nunca la crea. La capacidad se publica una vez, con un nombre, una versión y un techo. Y después cualquier número de proyectos apunta a ella.

*[Rellenar: alias `embed`, text-embedding-3-small, DataZoneStandard, 20k, endpoint embeddings, owner.]*

Cinco campos y un botón. Mirad lo que significa cada uno. El alias es un solo nombre para tres recursos: el despliegue en Foundry, el modelo en el gateway y el alias que llaman los proyectos. Si cambia, cambian los proyectos: por eso es estable.

La versión la dejo vacía. No la adivino ni la escribo a mano: la acción lee el catálogo de la región y coge la versión viva. Una lista de versiones fija en una plantilla envejece en meses.

Y el techo: veinte mil tokens por minuto. La capacidad es eso dividido por mil, redondeado hacia arriba: veinte. Ese número es el total para todos los que llamen, no de este equipo.

*[Lanzar. Mientras corre.]*

Y aquí está lo que no ha pasado: no he abierto un ticket, no he tocado Terraform y no he pedido permiso a nadie. El formulario ejecuta una lista aprobada que vive en un fichero del repositorio. Eso es lo que lo mantiene siendo un formulario y no un panel de control: el día que esa lista exista solo en un campo del portal, la regla deja de estar en una pull request y deja de verse.

*[Foundry: el despliegue.]*

El despliegue, con capacidad veinte. Diez segundos, medido ayer. Y sin un `apply`.

*[AI Gateway: el alias.]*

Y el alias en el gateway, con su ruta. Dos cosas que me costaron la tarde: la ruta no es decoración, sin ella el gateway tiene una URL y contesta 404. Y la URL se lee de la respuesta de la API, nunca se compone con cadenas, porque el host lleva un sufijo que se genera en cada creación.

*[Terminal: llamada con la clave de la demo 1.]*

Y la prueba: la misma clave de la demo uno, contra el alias nuevo, y devuelve un vector. La clave identifica al que llama, no al endpoint: abre todo lo que se publique aquí.

Y si vuelvo a lanzar el formulario con lo mismo, no crea nada y no falla. Si lo lanzo con otro modelo sobre el mismo alias, se para y me dice que publique otro alias. Eso también es la plataforma: fallar cerrado, y con una frase que se entiende.

### 33/36 · `gate-fail` — 17:38 · 2:00

Y ahora la parte que no depende de Azure: el gate.

Cuatro métricas deterministas. Sin juez de lenguaje en el merge: un check requerido tiene que ser reproducible; si un día dice que sí y otro que no, no es un check.

`invented_owners` es un conteo con umbral cero, no una media. Una media sobre veinte casos esconde un nombre inventado, y un nombre inventado en un acta es una persona que no existe en un documento que alguien va a enviar.

La latencia y el coste se reportan, pero no bloquean: el gate decide sobre corrección, no sobre rendimiento. Y solo se ejecuta en las pull requests que tocan el agente o las evaluaciones; si corre en todas, lo acabas desactivando.

*[Esta es la salida real de la rama `demo/gate-fails`, con un prompt «optimizado» para gastar menos tokens.]*

`decisions_recall` 0.625, por debajo del 0.80. `owner_accuracy` 0.925. Y `invented_owners`: 3, con umbral cero. Tres nombres que no existen: c03, c07 y c17.

Los fixtures son sintéticos, y lo digo yo antes de que lo diga otro: demuestran que el gate funciona, no que un modelo funcione. En el repositorio está el generador a la vista y el aviso.

`decisions_recall` 0.625, por debajo del 0.80. `owner_accuracy` 0.925. Y `invented_owners`: 3, con umbral cero. Tres nombres que no existen: c03, c07 y c17.

Los fixtures son sintéticos, y lo digo yo antes de que lo diga otro: demuestran que el gate funciona, no que un modelo funcione. En el repositorio está el generador a la vista y el aviso.

### 34/36 · `pr-gate` — 17:40 · 0:35

Y esto es la pull request real, la número uno del repositorio. Pública, abierta y en rojo.

La descripción dice lo que escribiría una persona: «un prompt más barato, cuarenta por ciento menos de tokens». Al gate no le importa la intención. Le importan los números.

*[Abre la PR en vivo y refresca.]*

### 35/36 · `demo-3` — 17:41 · 2:15

Demo tres: una pull request que no puede mergearse.

*[La PR con el check en rojo.]*

El check está en rojo, y el botón de merge está bloqueado por la protección de rama. No por cortesía: porque `main` exige ese check por nombre, y ese nombre es el mismo que da el run en rojo.

Y no estoy arreglando nada: esta es la pull request tal y como la dejé, y el rojo es el que veríais vosotros si la abrierais ahora.

*[Leer el detalle del run.]*

Y aquí está por qué: 0.625 contra 0.80 de mínimo, y tres nombres inventados.

Un check que avisa no es un check. Es un comentario con mejor formato.

Y esta es la demo que sostiene la charla, porque no necesita que Azure esté arriba. Si se cae todo lo demás, esto sigue siendo verdad.

---

## Capítulo 8 · Día dos · 17:43 → 17:48 (5 min)

### — · `after-section` **· ya no está en el deck** — 17:43 · 0:10

Y para terminar: el día dos. Lo que pasa cuando ya hay diez equipos.

### — · `lineage` **· ya no está en el deck** — 17:43 · 0:50

Linaje aquí no significa linaje de datos. Significa trazabilidad: equipo, modelo, cambio y petición.

Dos preguntas, dos sitios. Por qué esta respuesta es mala: las trazas de Foundry. Cuánto gasta el equipo X: el gateway.

Y por eso no hay un dashboard para las dos. Un dashboard que intenta contestar las dos preguntas es un dashboard que nadie usa.

El enlace entre los dos es el equipo, y el gateway lo añade a la telemetría porque la clave tiene nombre.

Y eso se decide una vez, en el formulario, cuando alguien escribe el nombre del equipo. Otra razón para no dejar ese campo en blanco.

### — · `after` **· ya no está en el deck** — 17:44 · 1:35

Y lo difícil, que casi nadie enseña: la plantilla cambia.

Diez equipos ya tienen su repo. Sale la versión dos de la plantilla, con una regla corregida. Arriba: los repos viejos no se enteran, cada equipo diverge, y en seis meses nadie sabe qué versión corre. Diez copias, diez reglas. Eso es copiar y pegar con pasos extra.

Tres opciones, de menos a más esfuerzo. Relanzar la plantilla con un diff y que el equipo lo acepte. Un bot tipo Renovate que abra una pull request en cada repo, que pasa por el mismo gate. O un paquete compartido que consuman los repos.

Elige una antes del décimo equipo. Nada de esto está construido en el repositorio: es el siguiente paso, y la diapositiva lo dice.

Y elígela con el gate delante: las tres tienen que pasar por el mismo check, o la actualización se convierte en el agujero por el que entra la regla mala. Una plantilla v2 que se salta el gate no es una mejora, es una regresión con número de versión.

Y también es día dos: cerrar el bypass con Azure Policy, mover un proyecto de dev a producción y retirar un modelo del catálogo sin romper a nadie.

### — · `limits` **· ya no está en el deck** — 17:46 · 1:15

Y termino con un límite de lo que acabo de enseñar, porque es lo más útil que os puedo dejar.

Ejecución real: en una copia del repositorio renombré el campo `due` a `deadline` en todas las respuestas grabadas. Quien lee `due` pierde todas las fechas. El gate siguió en verde.

Y no es un bug: `schema_valid` comprueba que los campos obligatorios estén y estén bien formados. `due` es opcional, así que si falta, es válido. El gate comprueba forma, no significado.

Un detalle que casi me hace contar una mentira: las comillas escapadas del comando no son cosméticas. Sin ellas la sustitución no ocurre, el campo conserva su nombre y el verde no significa nada. Cuenta las sustituciones antes de fiarte del run.

Detectarlo de verdad exige un test de contrato del consumidor, que es otro fichero y otra conversación. Lo que sí puedo decir: un gate es tan bueno como su dataset. El mío es sintético y lo dice.

### 36/36 · `closing` — 17:47 · 0:30

Un formulario, un gateway y un gate.

Habilitar IA en un proyecto tiene que costar un formulario, no un ticket. Todo lo demás es una decisión que alguien debería haber dejado escrita.

El repositorio y la presentación son públicos, están en la última diapositiva. Gracias.

*[Preguntas a partir de aquí.]*

---

# Chuleta

## Si vas tarde

Marca lo que te saltes **en voz alta** («esto lo dejo para el final / está en el repo») y sigue. Por orden:

1. La anécdota del 504 en `action-code` (20 s).
2. El capítulo 8 completo menos `closing` (4 min).
3. La demo 2 de publicar capacidad (3:45): es la única que se puede contar en voz alta sin ejecutarla.

La demo 1 y la del gate son **intocables**.

Nunca sacrifiques: capítulo 2, capítulo 4 y la demo del gate.

## URLs y nombres

- Portal: `https://backstage.k3rman.com` (entra como invitado; el botón dice `Enter`)
- Plantilla: `/create/templates/default/ai-agent`
- Repo: `github.com/Kerman-Sanjuan/backstage-foundry`
- PR roja: `github.com/Kerman-Sanjuan/backstage-foundry/pull/1`
- Gateway: `gw-ksm-aigw-we-01`, grupo `rg-ksm-acl-aigw-we-01`, `westeurope`
- Foundry: `aifnd-ksm-aigw-we-01`

## Diez minutos antes

```bash
gh workflow run demo-azure.yml --ref main -f action=up -f alert_email=kerman.sanjuan@plainconcepts.com
gh workflow run demo-azure.yml --ref main -f action=status
```

- El `up` tarda entre 3 y 8 minutos: lánzalo con margen, no en el último minuto.
- El host del gateway **es nuevo en cada `up`**: copia la URL del run, no de una nota.
- Si el `up` falla con `FlagMustBeSetForRestore`, la cuenta está en la papelera: se purga en el portal (Azure AI services → Manage deleted resources) o con el workflow, si la identidad tiene el permiso.
- Abre las pestañas —portal, Azure con el proyecto, y la PR roja— y refresca la PR: que el último run sea el del árbol que vas a presentar.

## Tres cosas que no se dicen

1. «APIM». Es **Azure AI Gateway**, y es otro recurso.
2. «La suscripción del gateway». Es una **clave** (`apiKeys`).
3. «Esto no se ha probado». El 29 de noviembre se probó de punta a punta: proyecto, clave, repo y catálogo. Lo único que no está probado en vivo es el día dos.

## Si preguntan

- **«¿Y si uso Foundry a pelo, sin todo esto?»** Para un equipo, perfecto: las cuotas de Foundry bastan. Esto empieza a valer cuando hay varios equipos compartiendo capacidad y alguien tiene que repartirla.
- **«¿Esto no lo hace APIM?»** APIM cuenta tokens por suscripción; aquí el contador es la clave del equipo, y el mes es dinero. Además es otro producto, otro recurso.
- **«¿Backstage está graduado?»** Incubating, CNCF. Ni graduated ni nada parecido.
- **«¿Cuánto tarda de verdad un alta?»** No lo he medido y no voy a inventarlo. La demo es el tiempo real.
- **«¿Los fixtures son reales?»** No: son sintéticos y el repo lo dice. Prueban el gate, no el modelo.

## Lo que queda pendiente (no lo prometas en público)

- Rotar el client secret del portal: se pegó en un chat, así que está comprometido.
- Permiso de purga a nivel de suscripción, para que el `up` sea autónomo después de un `down`.
- Grabar 40-60 s de respaldo de cada demo: la sesión es online.
- Revisar la lista de modelos de la plantilla antes de la sesión: envejece en meses.
