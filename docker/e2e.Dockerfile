FROM node:26.15.1-bookworm-slim@sha256:91800df00693b328158b9ed5ed77eb28d63afdba500fed37789eed57dc17e214 AS toolchain

RUN if [ "$(npm --version)" != "11.21.3" ]; then npm install --global npm@11.21.3; fi

FROM mcr.microsoft.com/playwright:v1.66.1-noble@sha256:6e51ecafc37cbc4a35e851b5610767561f89e7f0de7d2e91032b74a24f854199

# Match the native toolchain while keeping the official Playwright browsers.
COPY --from=toolchain /usr/local/bin/node /opt/dndgul/bin/node
COPY --from=toolchain /usr/local/lib/node_modules/npm /opt/dndgul/npm
ENV PATH="/opt/dndgul/bin:${PATH}"
RUN ln -s ../npm/bin/npm-cli.js /opt/dndgul/bin/npm \
	&& test "$(node --version)" = "v26.15.1" \
	&& test "$(npm --version)" = "11.21.3" \
	&& mkdir -p /workspace && chown pwuser:pwuser /workspace

WORKDIR /workspace
USER pwuser
COPY --chown=pwuser:pwuser . .
RUN npm ci && test "$(node_modules/.bin/playwright --version)" = "Version 1.66.1"

CMD ["npm", "run", "test:e2e"]
