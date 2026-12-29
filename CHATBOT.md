# Lucber AI — configuración en Vercel

## 1. Cloudflare Workers AI
- Ingresá a https://dash.cloudflare.com/ y habilitá Workers AI.
- En la cuenta copiá el Account ID. Creá un token específico de Workers AI, con permisos Workers AI Read y Edit, limitado a esa cuenta: https://developers.cloudflare.com/workers-ai/get-started/rest-api/
- El modelo está fijado a Llama 3.1 8B FP8 Fast, que admite mensajes y tiene tarifa de neuronas publicada. No habilites un plan de pago si no querés consumo por encima del cupo gratuito.

## 2. Neon
- Creá una base PostgreSQL en https://console.neon.tech/.
- Ejecutá el contenido de db/chatbot.sql una sola vez en el SQL Editor.
- Copiá la cadena de conexión desde Connect. Preferí un usuario dedicado, sin privilegios de administración, con lectura/escritura solamente en las tablas del chatbot. Si usás el rol propietario inicial, migrá a uno limitado antes de producción.
- Las consultas presupuestadas aparecen en lucber_chat_leads. Para consultar desde el SQL Editor: SELECT * FROM lucber_chat_leads ORDER BY created_at DESC;
- Los mensajes de IA no se almacenan permanentemente en Neon por defecto. Solo se guardan los últimos seis si el cliente marca la casilla opcional al enviar una solicitud. Neon almacena datos de contacto únicamente con consentimiento explícito. El proveedor de IA recibe las consultas para generar respuestas; no se envían los campos del formulario de contacto al modelo. Revisá la política de privacidad de tu sitio antes de publicar.

## 3. Variables
Copiá .env.example a .env.local para probar localmente. NO compartas ni subas las claves.
- CLOUDFLARE_ACCOUNT_ID
- CLOUDFLARE_API_TOKEN
- DATABASE_URL
- CHAT_RATE_SECRET (cadena aleatoria de al menos 32 caracteres; ver comando en .env.example)
- CHAT_DAILY_LIMIT (opcional, 200 por defecto)

En Vercel: Project Settings > Environment Variables. Cargá las mismas variables, como secretos, en los entornos necesarios y redeploy. Nunca uses NEXT_PUBLIC_ para estas claves. .gitignore ya excluye .env* excepto .env.example.
Eliminá cualquier configuración de Output Directory que apunte a out/. Framework: Next.js. El backend es una función de Next.js, no hace falta administrar un servidor aparte.

## 4. Probar
npm ci
npm run typecheck
npm run build
npm run dev

Abrí la página principal. Probá consultar "¿Cuánto cuesta una landing?" y "Quiero una tienda online", luego enviá un presupuesto de prueba y verificá la fila en Neon. Probá también sin credenciales: se muestra un aviso con WhatsApp como alternativa, no una respuesta simulada. Eliminá los registros de prueba una vez verificados.

## 5. Límites y alcance
- Hasta 200 llamadas al día a la IA entre todos los visitantes (día UTC), 20 por IP/día; hasta 100 solicitudes de contacto/día y 5 por IP/día. Se aplica un contador persistente en Neon, con actualización atómica por contador. Cada intento reservado consume cupo incluso si falla el proveedor. La IP se guarda como HMAC, no en texto plano. No es una garantía exacta de neuronas ni reemplaza las cuotas de Cloudflare; también aplican los límites de Neon y Vercel. Reducí CHAT_DAILY_LIMIT si el consumo real es mayor.
- El chatbot está en la portada comercial. No aparece dentro de las tiendas demo.
- El historial permanece en memoria del navegador hasta recarga o reinicio. Los contactos se consultan desde Neon; no se incluye todavía un CRM administrativo web.
- La interfaz de chat usa sólo texto plano; el servidor limita longitud de mensajes e historial, aplica rate limit y no devuelve errores internos. Los datos de negocio se extraen de lib/content.ts.
- Un modelo puede equivocarse. Verificá calidad de respuestas, privacidad y casos de abuso antes de exponerlo a clientes.
