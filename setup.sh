#!/bin/bash

echo "🚀 Setting up clirnar..."
echo ""

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check Flutter installation
echo -e "${BLUE}Checking Flutter installation...${NC}"
if ! command -v flutter &> /dev/null; then
    echo -e "${YELLOW}⚠️  Flutter is not installed. Please install Flutter first.${NC}"
    echo "Visit: https://flutter.dev/docs/get-started/install"
    exit 1
fi
echo -e "${GREEN}✓ Flutter found${NC}"

# Check Node.js installation
echo -e "${BLUE}Checking Node.js installation...${NC}"
if ! command -v node &> /dev/null; then
    echo -e "${YELLOW}⚠️  Node.js is not installed. Please install Node.js first.${NC}"
    echo "Visit: https://nodejs.org/"
    exit 1
fi
echo -e "${GREEN}✓ Node.js found${NC}"

# Check Firebase CLI
echo -e "${BLUE}Checking Firebase CLI...${NC}"
if ! command -v firebase &> /dev/null; then
    echo -e "${YELLOW}⚠️  Firebase CLI is not installed. Installing...${NC}"
    npm install -g firebase-tools
fi
echo -e "${GREEN}✓ Firebase CLI found${NC}"

# Install Flutter dependencies
echo ""
echo -e "${BLUE}Installing Flutter dependencies...${NC}"
cd flutter_app
flutter pub get
cd ..
echo -e "${GREEN}✓ Flutter dependencies installed${NC}"

# Install Cloud Functions dependencies
echo ""
echo -e "${BLUE}Installing Cloud Functions dependencies...${NC}"
cd firebase/functions
npm install
cd ../..
echo -e "${GREEN}✓ Cloud Functions dependencies installed${NC}"

# Create .env files if they don't exist
echo ""
echo -e "${BLUE}Setting up environment files...${NC}"
if [ ! -f "flutter_app/.env" ]; then
    cp flutter_app/.env.example flutter_app/.env
    echo -e "${YELLOW}📝 Created flutter_app/.env - Please add your credentials${NC}"
else
    echo -e "${GREEN}✓ flutter_app/.env exists${NC}"
fi

if [ ! -f "firebase/functions/.env" ]; then
    cp firebase/functions/.env.example firebase/functions/.env
    echo -e "${YELLOW}📝 Created firebase/functions/.env - Please add your credentials${NC}"
else
    echo -e "${GREEN}✓ firebase/functions/.env exists${NC}"
fi

echo ""
echo -e "${GREEN}✅ Setup complete!${NC}"
echo ""
echo -e "${BLUE}Next steps:${NC}"
echo "1. Create a Firebase project at https://console.firebase.google.com"
echo "2. Run: firebase login"
echo "3. Run: firebase use --add"
echo "4. Edit flutter_app/.env with your Firebase credentials"
echo "5. Edit firebase/functions/.env with your Stripe keys"
echo ""
echo -e "${BLUE}To run the app:${NC}"
echo "  Development: cd flutter_app && flutter run -d chrome"
echo "  With emulators: firebase emulators:start (in one terminal)"
echo "                  cd flutter_app && flutter run -d chrome (in another)"
echo ""
echo -e "${BLUE}To deploy:${NC}"
echo "  cd flutter_app && flutter build web --release"
echo "  cd .. && firebase deploy"
echo ""
