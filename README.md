# RainTrack

Aplicativo de **monitoramento pluviométrico e agrometeorológico** para municípios brasileiros. Foi desenvolvido como ferramenta de apoio a uma pesquisa de mestrado sobre **agricultura no semiárido**.

O usuário consulta a chuva e as variáveis agrícolas de qualquer município, em qualquer período desde 1940. Ele vê indicadores e gráficos e pode **exportar os dados com fonte, modelo e metodologia**, de forma reproduzível e citável.

> Os valores são **estimativas de reanálise e de modelos numéricos** para uma célula de grade. Eles não substituem a medição de um pluviômetro. Veja [Limitações](#limitações).

---

## Funcionalidades

### Monitoramento (chuva)
- Busca de municípios brasileiros. A ordenação prioriza o nome exato, as capitais e a população.
- Períodos: **últimas 24 h** (série horária), **7, 15 e 30 dias**, **mês**, **ano** ou **intervalo personalizado** desde 01/01/1940.
- Indicadores: acumulado, média diária, dias com chuva (≥ 1 mm), **dia mais chuvoso**, **maior sequência de dias secos** e dias secos até o fim do período.
- **Estatística descritiva:** média, mediana, desvio-padrão amostral (n − 1), coeficiente de variação, mínimo e máximo, n e intensidade média (SDII). Em períodos longos, também para os totais mensais.
- Gráfico com eixo e unidade, linha da média, destaque do dia (ou mês) mais chuvoso e leitura do valor ao tocar.
- Tabela "dia a dia".

### Agrícola
- Temperatura do ar (mín./méd./máx.), umidade relativa, vento a 10 m, radiação solar e **ET₀ FAO-56**.
- **Balanço hídrico** (P − ET₀), dias com déficit e **índice de aridez** P/ET₀ com a classe da UNEP.
- **Veranico**, dias com Tmax ≥ 35 °C e **graus-dia**, com temperatura-base configurável.
- **Umidade do solo** em 4 camadas (0–7, 7–28, 28–100 e 100–255 cm), **água armazenada em 0–100 cm (mm)** e temperatura do solo.

### Pesquisa e reprodutibilidade
- **Escolha do modelo de dados:** `best_match`, `ecmwf_ifs`, `era5` ou `era5_land`. O modelo escolhido fica registrado em cada exportação.
- **Exportação CSV** com cabeçalho de metadados: município, coordenadas pedidas e da **célula de grade**, elevação, fuso, período, modelo, indicadores, **URL exata da consulta**, data e hora da consulta, citações e licença.
- Cartão **Fonte e metodologia** em cada consulta, com as referências (DOI).
- **Mapa** com o município, a **célula de grade do modelo** (a área que o valor representa) e a distância até o centro do município.

### Conta
- Login por e-mail e senha (Firebase Authentication).
- **Favoritos** sincronizados entre aparelhos (Cloud Firestore) e histórico de pesquisas recentes (local).

---

## Stack

| Camada | Tecnologia |
|---|---|
| Framework | **Expo SDK 58** + **React Native 0.88** + **React 19.3** |
| Linguagem | **TypeScript 6** (modo `strict`) |
| Navegação | **Expo Router 58** (rotas por arquivo em `src/app/`, abas em JavaScript) |
| Web | `react-native-web` + `react-dom` (bundler Metro) |
| Autenticação | **Firebase Authentication** (SDK JavaScript 13, e-mail e senha) |
| Banco de dados | **Cloud Firestore**, apenas para os favoritos (`users/{uid}/favorites/{cityId}`) |
| Armazenamento local | `@react-native-async-storage/async-storage` (sessão, modelo escolhido, recentes) |
| Dados meteorológicos | **Open-Meteo**: Geocoding API, Historical Weather API e Forecast API (sem chave) |
| Gráficos | Componentes próprios com `View` (sem biblioteca nativa) |
| Mapa | **Leaflet 1.9** (CDN) em `iframe` (web) ou `react-native-webview` (celular), com tiles **Esri World Dark Gray** |
| Exportação | `Blob` + download (web); `expo-file-system` + `expo-sharing` (celular) |
| Interface | `@expo/vector-icons` (Ionicons), `expo-haptics`, `expo-splash-screen` |

Tudo roda no **Expo Go** e no navegador, sem *development build*.

---

## Como rodar

Requisitos: **Node.js 22+** e npm. Para o celular, o app **Expo Go**.

```bash
npm install
cp .env.example .env.local     # preencha com a configuração do seu projeto Firebase
npx expo start --web --port 3000   # navegador
npx expo start                     # celular (leia o QR code com o Expo Go)
```

### Configurar o Firebase
1. Crie um projeto em <https://console.firebase.google.com>.
2. **Authentication**: ative o provedor **E-mail/senha**.
3. **Firestore Database**: crie o banco e, na aba **Regras**, publique o conteúdo de [`firestore.rules`](firestore.rules). Cada usuário só lê e escreve os próprios favoritos.
4. **Configurações do projeto → Seus apps → Web (`</>`)**: copie os valores para o `.env.local`.

As variáveis `EXPO_PUBLIC_FIREBASE_*` vão embutidas no app e **não são secretas**. A proteção dos dados vem das regras do Firestore.

### Verificações
```bash
npx tsc --noEmit                                  # tipos
npx expo export --platform web --output-dir /tmp/rt-web
npx expo export --platform android --output-dir /tmp/rt-android
```

---

## Estrutura

```
src/
├── app/                 rotas (Expo Router)
│   ├── _layout.tsx      providers + tela de login quando não há sessão
│   ├── (tabs)/          Monitoramento (index), Agrícola (agro), Favoritos, Conta
│   └── sobre.tsx
├── api/                 acesso à Open-Meteo (geocoding, chuva, variáveis agrícolas)
├── domain/              regras puras e testáveis: períodos, datas, estatística,
│                        indicadores agrícolas, modelos e citações, CSV, geografia
├── components/          gráficos, tabelas, cartões, mapa (components/map/)
├── screens/             telas
├── hooks/               carregamento de dados, favoritos, breakpoint
├── state/               cidade selecionada e recentes; preferências de pesquisa
├── auth/ · data/ · lib/ Firebase (auth, Firestore), salvar arquivo por plataforma
└── theme.ts             paleta e tokens visuais
```

Arquivos `*.native.ts(x)` são escolhidos pelo Metro no Android e no iOS; os arquivos sem sufixo, na web.

---

## Dados e metodologia

| Item | Definição |
|---|---|
| Variável de chuva | `precipitation_sum`: chuva + aguaceiros + neve em equivalente de água (mm/dia) |
| Dia chuvoso | precipitação **≥ 1 mm**; dia seco: abaixo disso |
| Dia corrente | **excluído** (incompleto); as datas seguem o fuso local do município |
| Dias sem dado | ficam fora da média, da estatística e das sequências secas (não são tratados como 0 mm) |
| Desvio-padrão | amostral (n − 1) |
| SDII | média da precipitação nos dias ≥ 1 mm (índice ETCCDI) |
| ET₀ | FAO-56 Penman-Monteith, calculada pela Open-Meteo |
| Balanço hídrico | Σ(P − ET₀) nos dias com as duas variáveis; não considera cultura (Kc) nem solo (CAD) |
| Índice de aridez | P/ET₀; classes da UNEP (1992): < 0,05 hiperárido · < 0,2 árido · < 0,5 semiárido · < 0,65 subúmido seco |
| Graus-dia | Σ max(0, (Tmax + Tmin)/2 − Tbase) |
| Água no solo | Σ umidade volumétrica × espessura: 0–7 cm (70 mm), 7–28 cm (210 mm) e 28–100 cm (720 mm) |
| Últimas 24 h | série horária do endpoint de previsão (`best_match`) |

### Modelos disponíveis

| Modelo | Resolução | Cobertura | Observação |
|---|---|---|---|
| `best_match` (padrão) | 9–25 km | 1940 → ontem | combina IFS (desde 2017), ERA5 e ERA5-Land; a série **mistura modelos** |
| `ecmwf_ifs` | ~9 km | 2017 → ontem | maior resolução, série curta |
| `era5` | 0,25° (~28 km) | 1940 → ~5 dias atrás | série homogênea mais longa, indicada para climatologia e tendências |
| `era5_land` | 0,1° (~11 km) | 1950 → ~5 dias atrás | algumas variáveis podem faltar |

Os modelos podem divergir bastante. Em novembro de 2026, em Campina Grande (PB), o `best_match` deu **39,3 mm** e o `era5` deu **7,0 mm**. Informe o modelo usado na metodologia.

### Como citar

- Zippenfenig, P. (2023). *Open-Meteo.com Weather API* [Computer software]. Zenodo. <https://doi.org/10.5281/ZENODO.7970649>
- Hersbach, H. et al. (2023). *ERA5 hourly data on single levels from 1940 to present* [Data set]. ECMWF. <https://doi.org/10.24381/cds.adbb2d47>
- Muñoz Sabater, J. (2019). *ERA5-Land hourly data from 2001 to present* [Data set]. ECMWF. <https://doi.org/10.24381/CDS.E2161BAC>

Dados da Open-Meteo sob licença **CC BY 4.0**. Contém informações do Copernicus Climate Change Service.

### Lendo o CSV exportado
As linhas de metadados começam com `#`:

```r
dados <- read.csv("raintrack_campina-grande_2026-11-01_2026-11-30_era5.csv", comment.char = "#")
```
```python
import pandas as pd
dados = pd.read_csv("raintrack_campina-grande_2026-11-01_2026-11-30_era5.csv", comment="#")
```

---

## Limitações

- Os valores representam a **média de uma célula de grade** (de ~9 a ~28 km), não um ponto. Chuvas convectivas localizadas podem ser subestimadas. Para validar, compare com estações da **AESA**, do **INMET** ou do **CEMADEN**.
- ERA5 e ERA5-Land têm cerca de **5 dias de atraso**; nesses dias o app mostra "sem dado".
- A umidade do solo usa uma **textura de solo genérica** do modelo. Para saber se há água disponível para a cultura, compare com a capacidade de campo e o ponto de murcha do solo local.
- O índice de aridez de um único mês é só indicativo. A classificação é climatológica e exige séries longas.

---

## Termos de uso dos serviços

- **Open-Meteo:** a API gratuita é para uso **não comercial** (limite de 10.000 chamadas por dia). Uso comercial exige um plano pago.
- **Mapa (Esri World Dark Gray):** não precisa de chave. Os termos da Esri pedem uma conta ArcGIS (gratuita) para uso em produção. Atribuição exibida no mapa: © Esri, HERE, Garmin, © OpenStreetMap.
- **Firebase:** o plano gratuito (Spark) atende o uso de pesquisa.
