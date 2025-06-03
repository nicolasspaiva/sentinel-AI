
# SentinelAI - Monitoramento Inteligente de Dispositivos IoT

SentinelAI é uma aplicação web moderna projetada para monitorar dispositivos IoT, fornecer feeds de alerta em tempo real, visualizar detalhes de dispositivos e configurar parâmetros de monitoramento com o auxílio de IA.

## Tecnologias Utilizadas (Versão Atual)

- **Framework Frontend:** Next.js (com App Router)
- **Linguagem:** TypeScript
- **UI:** React, ShadCN UI Components
- **Estilização:** Tailwind CSS
- **Funcionalidades de IA:** Genkit (com Google AI - Gemini)
- **Armazenamento de Dados (Local/Mock):** Arquivos JSON para dispositivos e tipos de dispositivos.

## Rodando o Projeto Localmente

Siga estas instruções para configurar e rodar o projeto SentinelAI em seu ambiente de desenvolvimento local.

### Pré-requisitos

- **Node.js:** Versão 18.x ou superior. Você pode baixar em [nodejs.org](https://nodejs.org/).
- **npm:** Geralmente vem instalado com o Node.js.
- **Git:** Para clonar o repositório. Você pode baixar em [git-scm.com](https://git-scm.com/).
- **(Opcional, para funcionalidades de IA) Chave de API do Google AI:** Para que as chamadas do Genkit aos modelos Gemini funcionem, você precisará de uma chave de API do Google AI Studio.

### 1. Clonar o Repositório

Abra seu terminal e clone o repositório do GitHub:

```bash
git clone git@github.com:fabegalo/sentinel-AI.git
cd sentinel-AI
```

### 2. Configurar Variáveis de Ambiente

O projeto utiliza um arquivo `.env` para variáveis de ambiente.
1.  Crie um arquivo chamado `.env` na raiz do projeto.
2.  Se você possui uma chave de API do Google AI e deseja testar as funcionalidades de IA do Genkit, adicione a seguinte linha ao seu arquivo `.env`:

    ```env
    GOOGLE_API_KEY=SUA_CHAVE_DE_API_AQUI
    ```

    Substitua `SUA_CHAVE_DE_API_AQUI` pela sua chave real. Se você não configurar esta chave, a aplicação ainda rodará, mas as funcionalidades que dependem de chamadas ao modelo de IA (como sumarização de dados de dispositivos, sugestão de configurações, etc.) podem não funcionar ou retornarão erros.

### 3. Instalar Dependências

Navegue até a pasta do projeto no terminal e instale as dependências necessárias usando npm:

```bash
npm install
```

### 4. Rodar o Servidor de Desenvolvimento

Após a instalação das dependências, você pode iniciar o servidor de desenvolvimento do Next.js:

```bash
npm run dev
```

Isso iniciará a aplicação Next.js. Por padrão, ela estará acessível em `http://localhost:9002`. As funcionalidades de IA do Genkit estarão operacionais através deste servidor, desde que a chave de API esteja configurada.

### 5. Build para Produção (Opcional)

Se você deseja fazer o build da aplicação para um ambiente de produção:

```bash
npm run build
```

Este comando criará uma versão otimizada da sua aplicação na pasta `.next`.

### 6. Iniciar o Servidor de Produção (Opcional)

Após fazer o build, você pode iniciar o servidor de produção:

```bash
npm run start
```

Este comando iniciará a aplicação a partir dos arquivos de build otimizados. Por padrão, ela também estará acessível em `http://localhost:9002` (ou na porta especificada se o script `start` no `package.json` for modificado).

### Estrutura de Dados Local

Os dados dos dispositivos e tipos de dispositivos são atualmente armazenados em arquivos JSON localizados em:
- `src/data/devices.json`
- `src/data/deviceTypes.json`

Você pode modificar esses arquivos para adicionar, remover ou alterar dispositivos e suas configurações para fins de teste.

## Funcionalidades Principais

- **Painel (Dashboard):** Visão geral do status dos dispositivos IoT conectados.
- **Feed de Alertas:** Notificações em tempo real sobre comportamentos anômalos.
- **Detalhes do Dispositivo:** Métricas, dados históricos e configurações individuais.
- **Painel de Configuração:** UI para ajustar parâmetros de monitoramento, limites de anomalia e preferências de notificação.
- **Análise por IA (Genkit):**
    - Geração de explicações para anomalias.
    - Sugestão de mudanças de configuração para otimização.
    - Sumarização de dados de dispositivos.

## Tecnologias Potenciais para a Versão Final (Produção)

Para uma versão de produção robusta e escalável do SentinelAI, as seguintes tecnologias poderiam ser consideradas:

### 1. Banco de Dados
Em vez de arquivos JSON, um sistema de banco de dados mais robusto seria necessário:
- **Para Dados Relacionais (Dispositivos, Configurações, Usuários):**
    - **PostgreSQL** ou **MySQL:** Boas opções para dados estruturados, transações ACID e consultas complexas.
- **Para Dados de Séries Temporais (Métricas de IoT, Histórico de Alertas):**
    - **InfluxDB** ou **TimescaleDB (extensão do PostgreSQL):** Especializados para armazenar e consultar grandes volumes de dados de séries temporais de forma eficiente, o que é crucial para métricas de IoT.
- **Para Dados Flexíveis/Documentos (Configurações de Dispositivos específicas, Logs):**
    - **MongoDB** ou **Firebase Firestore:** Úteis se os esquemas dos dispositivos variarem muito ou para logs de aplicação. O Firestore integra-se bem com outros serviços Firebase.

### 2. Autenticação e Autorização
- **Firebase Authentication:** Solução gerenciada e fácil de integrar para autenticação de usuários (email/senha, social login, etc.).
- **Auth0:** Plataforma de identidade como serviço, robusta e flexível.
- **NextAuth.js:** Biblioteca popular para Next.js, suporta diversos provedores e estratégias de autenticação.

### 3. Ingestão e Processamento de Dados em Tempo Real (Métricas de IoT)
- **Google Cloud Pub/Sub:** Para enfileirar mensagens de forma assíncrona dos dispositivos IoT.
- **Google Cloud Functions ou Google Cloud Dataflow:** Para processar os dados recebidos do Pub/Sub, realizar transformações, persistir no banco de dados e disparar alertas.
- **Apache Kafka:** Para streaming de dados de alto volume e baixa latência.

### 4. Camada de API
- **Next.js API Routes:** Podem ser mantidas e expandidas para um backend mais completo.
- **Backend Dedicado:** Se a complexidade crescer, um framework backend como **Express.js (Node.js)**, **NestJS (Node.js/TypeScript)**, ou frameworks em **Python (Django/Flask)** ou **Go** poderiam ser usados para criar microserviços ou um monolito mais robusto.

### 5. Inteligência Artificial e Detecção de Anomalias
- **Genkit:** Manter para orquestração de chamadas a LLMs.
- **Vertex AI (Google Cloud):**
    - **Vertex AI Pipelines:** Para automação e gerenciamento do ciclo de vida de modelos de Machine Learning (MLOps).
    - **Vertex AI Training & Prediction:** Para treinar modelos customizados de detecção de anomalias usando os dados históricos dos dispositivos.
    - **Vertex AI Tabular Workflows ou AutoML:** Para criar modelos de ML com menos código, se a expertise em ML for limitada.
    - **Vertex AI Feature Store:** Para gerenciar e servir features para treinamento e inferência de modelos.

### 6. Implantação e Hospedagem
- **Firebase Hosting (com App Hosting):** Como já configurado com `apphosting.yaml`, é uma boa opção para aplicações Next.js.
- **Google Cloud Run:** Para hospedar a aplicação Next.js (e outros serviços backend) como contêineres stateless e escaláveis.
- **Google Kubernetes Engine (GKE):** Para orquestração de contêineres em arquiteturas de microserviços mais complexas.
- **Vercel:** Plataforma otimizada para deploy de aplicações Next.js.

### 7. Monitoramento e Logging (Aplicação e Infraestrutura)
- **Google Cloud Operations Suite (Logging, Monitoring, Trace):** Para observabilidade completa da aplicação e infraestrutura na Google Cloud.
- **Sentry, Datadog, New Relic:** Ferramentas de monitoramento de performance de aplicação (APM) e rastreamento de erros.

### 8. Sistema de Notificações
- **Firebase Cloud Messaging (FCM):** Para notificações push em aplicações web e móveis.
- **Serviços de Email Transacional:** SendGrid, Mailgun, AWS SES para enviar alertas por email.
- **Serviços de SMS:** Twilio, Vonage para alertas por SMS.

### 9. Armazenamento de Dados para IA
- **Google Cloud Storage:** Para armazenar datasets brutos, dados processados para treinamento de ML e artefatos de modelos.
- **BigQuery:** Para análise de dados em larga escala e como fonte de dados para treinamento de modelos de ML.

Esta lista abrange uma gama de tecnologias que poderiam levar o SentinelAI de um protótipo funcional para uma solução de produção completa e escalável. A escolha específica dependeria dos requisitos detalhados, orçamento e expertise da equipe.
```