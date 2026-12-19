# Nemo — API + Expo web on one free Render service
FROM node:20-bookworm AS web
WORKDIR /web
COPY mobile/package.json mobile/package-lock.json ./
RUN npm ci --legacy-peer-deps
COPY mobile/ ./
# Same-origin API when served from Express
ENV EXPO_PUBLIC_API_URL=
RUN npx expo export -p web --output-dir dist

FROM node:20-bookworm-slim AS api
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev
COPY backend/ ./
COPY --from=web /web/dist ./public
ENV NODE_ENV=production
ENV DATA_DIR=/data
RUN mkdir -p /data /app/uploads
EXPOSE 4000
CMD ["npm", "start"]
