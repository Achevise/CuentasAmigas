#!/bin/bash
set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo ""
echo "=================================="
echo "   CuentasAmigas — Setup para Mac"
echo "=================================="
echo ""

# 1. Comprobar Node.js
echo "🔍 Comprobando Node.js..."
if ! command -v node &> /dev/null; then
  echo -e "${YELLOW}Node.js no encontrado. Instalando via Homebrew...${NC}"
  if ! command -v brew &> /dev/null; then
    echo "Instalando Homebrew primero..."
    /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/homebrew/install/HEAD/install.sh)"
  fi
  brew install node
else
  echo -e "${GREEN}✓ Node.js $(node --version)${NC}"
fi

# 2. Comprobar Git
echo "🔍 Comprobando Git..."
if ! command -v git &> /dev/null; then
  echo -e "${YELLOW}Git no encontrado. Instalando Xcode Command Line Tools...${NC}"
  xcode-select --install
  echo "Vuelve a ejecutar este script después de instalar Xcode Tools."
  exit 1
else
  echo -e "${GREEN}✓ Git $(git --version | cut -d' ' -f3)${NC}"
fi

# 3. Clonar repositorio
DEST="$HOME/CuentasAmigas"
if [ -d "$DEST" ]; then
  echo -e "${GREEN}✓ Repositorio ya clonado en $DEST${NC}"
  cd "$DEST"
  git fetch origin
  git checkout claude/shared-expense-calculator-Q7Uos
  git pull origin claude/shared-expense-calculator-Q7Uos
else
  echo "📥 Clonando repositorio..."
  git clone https://github.com/Achevise/CuentasAmigas.git "$DEST"
  cd "$DEST"
  git checkout claude/shared-expense-calculator-Q7Uos
  echo -e "${GREEN}✓ Repositorio listo en $DEST${NC}"
fi

# 4. Instalar dependencias
echo ""
echo "📦 Instalando dependencias (puede tardar 1-2 min)..."
if ! npm install --legacy-peer-deps; then
  echo -e "${YELLOW}Primer intento fallido. Usando expo install para resolver versiones...${NC}"
  # Instalar paquetes base primero
  npm install react react-native firebase zustand nativewind tailwindcss \
    react-native-qrcode-svg react-native-svg \
    @react-native-async-storage/async-storage \
    @expo/vector-icons --legacy-peer-deps
  # Expo resuelve automáticamente las versiones correctas de sus paquetes
  npx expo install expo-router expo-camera expo-image-picker expo-sharing \
    expo-clipboard expo-file-system expo-status-bar \
    react-native-safe-area-context react-native-screens \
    react-native-gesture-handler react-native-reanimated
fi
echo -e "${GREEN}✓ Dependencias instaladas${NC}"

# 5. Configurar .env
echo ""
if [ ! -f ".env" ]; then
  cp .env.example .env
  echo -e "${YELLOW}⚠️  Archivo .env creado. Necesitas rellenarlo con tus credenciales de Firebase.${NC}"
  echo ""
  echo "  Abre este archivo:  $DEST/.env"
  echo "  Consigue las keys en: https://console.firebase.google.com"
  echo ""
  echo -e "${YELLOW}¿Quieres abrirlo ahora en el editor? [s/N]${NC}"
  read -r respuesta
  if [[ "$respuesta" =~ ^[Ss]$ ]]; then
    open -e .env  # Abre en TextEdit
  fi
else
  echo -e "${GREEN}✓ Archivo .env ya existe${NC}"
fi

# 6. Instalar Expo CLI si no existe
if ! command -v expo &> /dev/null && ! npx expo --version &> /dev/null 2>&1; then
  echo "📦 Instalando Expo CLI..."
  npm install -g expo-cli
fi

# 7. Arrancar
echo ""
echo "=================================="
echo -e "${GREEN}✅ ¡Todo listo!${NC}"
echo "=================================="
echo ""
echo "Para arrancar la app ejecuta:"
echo ""
echo "   cd $DEST"
echo "   npx expo start --tunnel"
echo ""
echo "Luego escanea el QR con la cámara del iPhone."
echo "(Asegúrate de tener Expo Go instalado en el iPhone)"
echo ""
echo -e "${YELLOW}¿Arrancar ahora? [s/N]${NC}"
read -r arrancar
if [[ "$arrancar" =~ ^[Ss]$ ]]; then
  echo "🚀 Arrancando Expo..."
  npx expo start --tunnel
fi
