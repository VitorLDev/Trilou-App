# Trilou

Aplicativo de acompanhamento de viagens metroferroviárias para Fortaleza e região.

## Documentação

- [Status e planejamento](docs/PROJECT_STATUS.md)
- [Histórico de execução](docs/EXECUTION_LOG.md)

## Stack

- React Native
- Expo SDK 58
- Expo Location
- TypeScript
- Expo Router
- Expo SQLite

## Funcionalidades atuais

- Fluxo inicial de seleção de linha e destino.
- Dados locais de transporte para Fortaleza.
- Banco SQLite com esquema relacional.
- Acompanhamento por GPS em primeiro plano (com permissão do usuário).
- Diagrama da linha com estações e destaque para posição atual e destino.
- Modo de depuração com coordenadas, precisão e distância até a estação mais próxima.
- Estados de localização: confirmada, estimada e indefinida.
- Alerta visual de preparação para desembarque.

## Desenvolvimento

```bash
npm install
npx expo start --web --port 8081
```

## Verificação

```bash
npx tsc --noEmit
npx expo-doctor
```

## Acompanhamento GPS

Na tela da viagem, selecione **GPS real** e inicie o acompanhamento. O app solicita permissão de localização em primeiro plano e mostra coordenadas, precisão e distância até a estação mais próxima. No navegador, é necessário usar HTTPS ou `localhost` e autorizar a localização.

O acompanhamento usa GPS real; o GPS só acompanha enquanto o app está aberto. Rastreamento em segundo plano/tela bloqueada e notificações nativas ainda não foram implementados.

## Status

O GPS real está integrado para acompanhamento enquanto o aplicativo permanece aberto. O rastreamento em segundo plano, as notificações nativas e a validação em aparelho físico ainda são pendências.