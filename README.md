# NetWatch

Plataforma de monitoramento para ambientes DevOps  
Trabalho Final – Redes de Computadores e Internet (IDP)  
**Aluno:** Mateus Nascimento de Mello – Matrícula 25101250

---

## O que é

O NetWatch é um sistema simples de monitoramento que mostra, em tempo quase real, o estado de quatro serviços comuns:

- Web Server (HTTP/HTTPS)
- Banco de Dados
- DNS
- SMTP

Ele tem dashboards por serviço + visão consolidada, regras de alerta em três níveis (verde / amarelo / vermelho) e envio de e-mail quando algo sai do normal. Também inclui alguns monitoramentos extras de segurança (pico de tráfego, força bruta, mudança de configuração e CVEs).

## Arquitetura (resumo)

```
[Exporters / Blackbox] → Prometheus → Backend (Node.js) → InfluxDB
                                              ↓
                                         Front-end (React)
                                              ↓
                                         E-mail (Nodemailer)
```

## Como subir (modo demo)

Requisitos: Docker + Docker Compose.

```bash
cp .env.example .env
# edite o .env se quiser (SMTP etc.)

docker compose up -d
```

Depois de ~1-2 minutos:

- Front-end: http://localhost:3000
- API: http://localhost:4000
- Prometheus: http://localhost:9090

O modo `DEMO_MODE=true` (já vem ligado no `.env.example`) gera métricas sintéticas e ocasionalmente injeta falhas para você ver os alertas funcionando.

## Estrutura do repositório

```
netwatch/
├── backend/          # API Node.js + regras de alerta
├── frontend/         # React + Chart.js
├── prometheus/       # Configuração do Prometheus
├── scripts/          # Scripts auxiliares (hash de config, demo etc.)
├── docs/             # Documentação extra
├── docker-compose.yml
├── .env.example
└── README.md
```

## Documentação

O relatório completo do trabalho está no arquivo PDF entregue na disciplina.  
Neste repositório você encontra o código-fonte e o guia rápido de instalação.

## Autor

Mateus Nascimento de Mello  
Matrícula: 25101250  
IDP – 2025
