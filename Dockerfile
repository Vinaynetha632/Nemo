# Nemo — API + Expo web on one free Render service
# better-sqlite3 v13 needs Node >= 22.14 (Node-API 10) or it segfaults (exit 139)
FROM node:22-bookworm AS web
WORKDIR /web
COPY mobile/package.json mobile/package-lock.json ./
RUN npm ci --legacy-peer-deps
COPY mobile/ ./
ENV EXPO_PUBLIC_API_URL=
RUN npx expo export -p web --output-dir dist

FROM node:22-bookworm-slim AS api
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev \
  && npm rebuild better-sqlite3 --build-from-source
COPY backend/ ./
COPY --from=web /web/dist ./public
ENV NODE_ENV=production
ENV DATA_DIR=/var/data
RUN mkdir -p /var/data /app/uploads
EXPOSE 4000
CMD ["node", "src/index.js"]
