# CuentasAmigas

App móvil de gastos compartidos para iOS y Android. Un solo código base con React Native (Expo), Firebase para sincronización en tiempo real y soporte offline.

## Características

- **Múltiples grupos** — Vacaciones, cenas, viajes... cada uno con su código propio
- **Participantes con peso** — Configura días y factor multiplicador por persona
- **Escanear tickets** — OCR con Google Cloud Vision para extraer el importe automáticamente
- **Liquidación inteligente** — Minimiza el número de transferencias entre personas
- **Reasignación** — Cambia el destinatario de un pago y el sistema recalcula
- **Tiempo real** — Todos los participantes ven los cambios al instante
- **Offline** — Funciona sin internet; sincroniza al reconectar
- **Sin registro** — Autenticación anónima, sin necesidad de cuenta

## Stack Tecnológico

| Capa | Tecnología |
|------|-----------|
| Framework | React Native + Expo SDK 52 |
| Routing | Expo Router v3 |
| Backend/Sync | Firebase Firestore |
| Auth | Firebase Anonymous Auth |
| OCR | Google Cloud Vision API |
| Estado | Zustand |
| Estilos | NativeWind (Tailwind CSS) |

## Configuración inicial

### 1. Instalar dependencias

```bash
npm install
```

### 2. Configurar Firebase

1. Crea un proyecto en [Firebase Console](https://console.firebase.google.com)
2. Activa **Firestore Database**
3. Activa **Authentication → Anonymous**
4. Crea una app web y copia la configuración
5. Despliega las reglas de seguridad:

```bash
firebase deploy --only firestore:rules,firestore:indexes
```

### 3. Configurar Google Cloud Vision (OCR)

1. En [Google Cloud Console](https://console.cloud.google.com), activa la **Cloud Vision API**
2. Crea una API key y restringe su uso a Cloud Vision API
3. Añade la key al archivo `.env`

### 4. Crear archivo `.env`

```bash
cp .env.example .env
# Edita .env con tus credenciales reales
```

### 5. Ejecutar la app

```bash
# iOS Simulator
npm run ios

# Android Emulator
npm run android

# Expo Go (para pruebas rápidas)
npm start
```

## Estructura del proyecto

```
src/
├── app/                    # Pantallas (Expo Router)
│   ├── index.tsx           # Home: lista de grupos
│   ├── create-group.tsx    # Crear nuevo grupo
│   ├── join-group.tsx      # Unirse con código o QR
│   └── group/[id]/
│       ├── index.tsx       # Gastos del grupo
│       ├── participants.tsx # Participantes
│       ├── summary.tsx     # Resumen de balances
│       ├── settlement.tsx  # Liquidación
│       ├── add-expense.tsx # Añadir gasto
│       ├── scan-receipt.tsx # Escanear ticket
│       └── invite.tsx      # Compartir QR/código
├── hooks/                  # Lógica Firebase (onSnapshot)
├── lib/
│   ├── settlement.ts       # Algoritmo de liquidación
│   ├── firebase.ts         # Configuración Firebase
│   ├── ocr.ts              # Integración Google Cloud Vision
│   └── groupCode.ts        # Generación de códigos únicos
├── store/                  # Estado global (Zustand)
└── types/                  # TypeScript interfaces
```

## Algoritmo de liquidación

El reparto se hace por **unidades-día** (días × factor):

```
peso_persona = días × factor
cuota_gasto  = importe × (peso_persona / peso_total)
balance      = pagado - cuota_total
```

Las transferencias se minimizan con un algoritmo greedy que empareja deudores con acreedores.

## Datos Firebase

```
groups/{groupId}
  ├── participants/{participantId}
  └── expenses/{expenseId}
```

## Licencia

MIT
