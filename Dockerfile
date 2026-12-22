# Stage 1: Build da SPA React + Vite
FROM node:20-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Stage 2: Servidor Nginx de Produção
FROM nginx:1.27-alpine
COPY --from=builder /app/dist /var/www/pulve-guard/dist
COPY infra/nginx/pulveguard.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
