FROM node:24-bookworm-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app

FROM base AS dependencies
COPY package*.json ./
COPY backend/package.json ./backend/
COPY frontend/package.json ./frontend/
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund --fetch-retries=2 --fetch-timeout=45000
COPY backend/prisma ./backend/prisma
RUN npm run generate

FROM dependencies AS build
COPY backend/src ./backend/src
COPY frontend ./frontend
COPY tsconfig*.json ./
RUN npm run build

FROM dependencies AS test
RUN apt-get update && apt-get install -y --no-install-recommends chromium fonts-liberation && rm -rf /var/lib/apt/lists/*
COPY backend/src ./backend/src
COPY frontend ./frontend
COPY tests ./tests
COPY tsconfig*.json eslint.config.mjs playwright.config.ts ./
COPY tools ./tools
RUN mkdir -p output && chown node:node output
USER node
ENV CI=true

FROM build AS production
RUN npm prune --omit=dev --no-audit --no-fund

FROM base AS runtime
ENV NODE_ENV=production
COPY --from=production /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/backend/prisma ./backend/prisma
USER node
EXPOSE 3080
CMD ["node", "dist/api/main.js"]
