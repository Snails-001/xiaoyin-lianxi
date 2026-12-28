FROM ghcr.nju.edu.cn/nginxinc/nginx-unprivileged:1.27-alpine

LABEL org.opencontainers.image.title="Xiaoyin Practice"
LABEL org.opencontainers.image.description="Offline-capable worksheet generator for math, Chinese, English, and printable templates"

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html /usr/share/nginx/html/index.html
COPY assets /usr/share/nginx/html/assets
COPY src /usr/share/nginx/html/src

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
