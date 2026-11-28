# syntax=docker/dockerfile:1
# node:sqlite가 들어 있는 Node 24를 쓴다
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
# Next.js 빌드 캐시를 빌드 사이에 유지해서 다시 빌드할 때 바뀐 부분만 컴파일한다
RUN --mount=type=cache,target=/app/.next/cache npm run build

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 NODE_NO_WARNINGS=1

# 자주 바뀌지 않는 것부터: 시작 스크립트, 운영용 패키지 (코드가 바뀌어도 캐시됨)
COPY docker-entrypoint.sh /usr/local/bin/
RUN sed -i 's/\r$//' /usr/local/bin/docker-entrypoint.sh && chmod +x /usr/local/bin/docker-entrypoint.sh \
 && mkdir -p /app/data && chown node:node /app/data
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev

# 앱 파일은 복사하면서 바로 소유자를 지정한다.
# (예전처럼 마지막에 chown -R /app을 하면 node_modules 전체를 매번 새 레이어로 복사해서 빌드가 1분 넘게 느려진다)
COPY --chown=node:node --from=build /app/.next ./.next
COPY --from=build /app/public ./public
COPY --from=build /app/src/lib ./src/lib
COPY --from=build /app/scripts ./scripts
COPY --from=build /app/seed ./seed
COPY --from=build /app/next.config.ts ./

USER node
VOLUME /app/data
EXPOSE 3000
ENTRYPOINT ["docker-entrypoint.sh"]
