FROM eclipse-temurin@sha256:8ad118b146aa92da815b576441acd6b42b38236797ad0b6edc8c200b85bb0734
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-venv && rm -rf /var/lib/apt/lists/*
RUN python3 -m venv /opt/v && /opt/v/bin/pip install --no-cache-dir r5py==1.1.7
# baixa o R5 durante a construção, para o contêiner rodar sem rede
RUN /opt/v/bin/python -c "import r5py"
ENTRYPOINT ["/opt/v/bin/python"]
