# syntax=docker/dockerfile:1
# Plateforme web d'administration : application Angular servie par nginx, qui relaie /api/
# vers la passerelle d'API (même origine : le cookie de rafraîchissement HttpOnly fonctionne
# sans CORS).
#   docker build -t lightway/admin-web .
#   docker run -p 8080:8080 -e API_GATEWAY_URL=http://api-gateway:3000 lightway/admin-web

ARG NODE_VERSION=24

# --- Compilation de production ---
FROM node:${NODE_VERSION}-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci
COPY . .
RUN npx ng build --configuration production

# --- Service statique (utilisateur sans privilèges, port 8080) ---
FROM nginxinc/nginx-unprivileged:1.29-alpine
# Adresse de la passerelle, substituée au démarrage dans la configuration nginx.
ENV API_GATEWAY_URL=http://api-gateway:3000 \
    DNS_RESOLVER=127.0.0.11
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist/lightway-front/browser /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=3s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
