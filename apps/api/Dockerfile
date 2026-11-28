FROM node:24-alpine AS build
RUN corepack enable
WORKDIR /repo
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm --filter api exec prisma generate
RUN pnpm --filter "api..." run build
RUN pnpm --filter api --legacy deploy --prod /out

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=4000
COPY --from=build /out/node_modules ./node_modules
COPY --from=build /out/dist ./dist
COPY --from=build /out/package.json ./
# Prisma CLI, schema and migrations, for the one-off `migrate` service in docker-compose
COPY --from=build /out/prisma ./prisma
COPY --from=build /out/prisma.config.ts ./
RUN mkdir -p /app/var/uploads/photos && chown -R node:node /app/var/uploads
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:4000/api/health || exit 1
CMD ["node", "dist/main"]
