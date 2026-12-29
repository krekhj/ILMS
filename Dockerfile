FROM node:24-bookworm-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
FROM base AS build
COPY package*.json ./
RUN npm ci
COPY api ./api
COPY prisma ./prisma
COPY web ./web
COPY tsconfig*.json ./
RUN npm run build && npm prune --omit=dev
FROM base AS runtime
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma ./prisma
USER node
EXPOSE 3080
CMD ["node", "dist/api/main.js"]
