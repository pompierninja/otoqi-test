ARG NODE_IMAGE=node:24.24.0-slim

# Prisma picks its schema engine by the libssl it detects, at install and when migrating.
FROM ${NODE_IMAGE} AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl \
  && rm -rf /var/lib/apt/lists/*

FROM base AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npx prisma generate && npm run build && npm prune --omit=dev

FROM base
ENV NODE_ENV=production
# The release job runs through npm, which would otherwise check the registry for its own updates.
ENV NPM_CONFIG_UPDATE_NOTIFIER=false
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/prisma.config.ts ./
# prisma.config.ts builds the release job's URL with src/database.
COPY --from=build /app/src/database ./src/database
USER node
CMD ["node", "dist/main.js"]
