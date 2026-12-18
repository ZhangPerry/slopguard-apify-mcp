FROM apify/actor-node:20

COPY package*.json ./
RUN npm --quiet set progress=false \
    && npm install --omit=dev --omit=optional \
    && rm -rf /root/.npm

COPY . ./

CMD ["node", "src/main.mjs"]
