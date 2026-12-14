ARG NODE_IMAGE=node:24.24.0-slim

FROM ${NODE_IMAGE} AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM ${NODE_IMAGE}
WORKDIR /app
# vite preview reads vite.config.ts for its /api proxy, and that config imports dev dependencies.
COPY --from=build /app/package.json /app/vite.config.ts ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
# Vite bundles that config into this folder at start: the one place its user may write.
RUN mkdir -p node_modules/.vite-temp && chown node node_modules/.vite-temp
USER node
CMD ["node_modules/.bin/vite", "preview", "--host", "0.0.0.0", "--port", "8080", "--strictPort"]
