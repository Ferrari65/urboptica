# Experimentos

Provas de conceito descartáveis. Nada aqui é importado pelo produto. Cada pasta tem seu registro.

## Ambiente
Windows 11, Python 3.13.5; Docker 28.3.2 com 32 CPUs lógicas e 31 GiB visíveis.

## Instalação (na raiz do projeto, Git Bash)
```bash
python -m venv .venv
.venv/Scripts/python -m pip install -r experiments/requirements.txt
.venv/Scripts/python -c "import duckdb;duckdb.connect(config={'extension_directory':'data/tools/duckdb_ext'}).execute('install spatial')"
curl -L -o data/tools/gtfs-validator-8.0.1-cli.jar https://github.com/MobilityData/gtfs-validator/releases/download/v8.0.1/gtfs-validator-8.0.1-cli.jar
# SHA-256 19293ddd9b6f954f216d4f12054bd8a3232921751c4484339e339764a91000e2
docker pull eclipse-temurin@sha256:d77e090ae1f6970c047b443c6f0a6c1358b0426d44432bb5a7753408cd43de0d
```

| Componente | Versão | Licença | Origem |
|---|---|---|---|
| DuckDB | 1.5.6 | MIT | PyPI |
| extensão spatial | 04270fe | MIT; bibliotecas embutidas com licenças próprias, não revisadas | repositório `core` do DuckDB |
| h3 (Python) | 4.5.1 | Apache-2.0 | PyPI |
| GTFS Validator | 8.0.1 | Apache-2.0 | GitHub MobilityData |
| eclipse-temurin | 21-jre, por digest | licenças da imagem não revisadas | Docker Hub (imagem oficial) |

Licenças de DuckDB e h3 informadas de memória, a conferir nos pacotes. Nenhum serviço permanente e nenhuma porta exposta.
