# OG Fitness | Gestão de Academia

Sistema web para academias de condomínio que registra a ocupação a cada 30 minutos e controla o ponto dos professores. Os professores fazem a contagem de alunos direto do celular ou do tablet da recepção, e a gestão acompanha o histórico, os horários de pico e as horas trabalhadas em um só lugar.

Acesso ao sistema: [og-fitness-react.vercel.app](https://og-fitness-react.vercel.app)

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?logo=supabase&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?logo=vercel&logoColor=white)

## Sobre o projeto

Em academias de condomínio não há recepção fixa, então saber quantas pessoas estão treinando em cada horário costuma depender de anotações soltas. O OG Fitness resolve isso com uma grade de horários de 30 minutos: a cada faixa, o professor responsável registra quantos alunos estão presentes, e o sistema compara o número com a capacidade da academia e sinaliza quando o espaço está perto do limite.

O mesmo sistema cuida do ponto dos professores, com registro de entrada e saída e relatório mensal de horas para a gestão.

## Funcionalidades

Professor
- Login com usuário e PIN de 6 números, com teclado numérico na tela para uso em tablets
- Lembrete da próxima contagem, com o progresso das contagens do dia
- Linha do tempo com um cartão por horário, filtrável por manhã, tarde e noite
- Registro rápido de alunos com botões de -5, -1, +1 e +5
- Indicador de lotação com aviso de atenção e de capacidade máxima
- Registro de ponto (entrada e saída) com histórico e correção de horário

Gestão
- Planilha de ocupação com visão em matriz e em log detalhado, com exportação em planilha
- Gráficos de ocupação por horário e por dia da semana
- Cadastro e controle de acesso dos professores
- Relatório mensal de horas trabalhadas
- Configurações da academia: capacidade, limite de atenção, horário de funcionamento e alerta sonoro
- Login com e-mail, senha e verificação em duas etapas

## Telas do professor

### Acesso e registro de contagem

O professor entra com usuário e PIN. Ao registrar uma contagem, escolhe a data e o horário, ajusta a quantidade de alunos pelos botões grandes e vê na hora quanto da capacidade está ocupada.

<table>
  <tr>
    <td align="center" valign="top">
      <img width="720" height="785" alt="professor-login" src="https://github.com/user-attachments/assets/4faba0dc-4e74-420c-8cdf-d07d9347c7d0" />
      <sub>Login do professor</sub>
    </td>
    <td align="center" valign="top">
      <img width="740" height="785" alt="professor-contagem" src="https://github.com/user-attachments/assets/53b3f9cc-bc2d-4340-a38e-30ec95a95cfd" />
      <sub>Nova contagem de alunos</sub>
    </td>
  </tr>
</table>

### Painel do dia

O painel reúne a ocupação atual no cabeçalho, o aviso de contagem pendente com a barra de progresso do dia, quatro indicadores (horários registrados, média de alunos, pico do dia e status geral) e a linha do tempo com todos os horários de 30 minutos. Cada cartão mostra a contagem registrada e um selo de status (Normal, Alto ou Lotado).

<p align="center">
  <img width="1400" height="639" alt="professor-painel" src="https://github.com/user-attachments/assets/2c57868b-b953-4f7c-b05f-b4a0a4af3dff" />
</p>

### Meu ponto

A tela de ponto mostra se o professor está em expediente e libera só o botão que faz sentido: depois de registrar a entrada, o botão de saída é habilitado, e o contrário. Os registros recentes podem ser corrigidos pelo próprio professor.

<p align="center">
  <img width="1400" height="639" alt="professor-ponto" src="https://github.com/user-attachments/assets/05dc24f4-33d2-4a6c-bf35-25777258f118" />
</p>

## Telas da administração

### Acesso com verificação em duas etapas

O gestor entra pela aba Gestor, com e-mail e senha, e confirma o acesso com um código de seis dígitos gerado por um aplicativo autenticador. No primeiro acesso, o sistema mostra um QR code para configurar o aplicativo.

<table>
  <tr>
    <td align="center" valign="top">
      <img width="720" height="785" alt="admin-login" src="https://github.com/user-attachments/assets/d32e36d3-75a8-472f-b824-88644443205a" />
      <sub>Login do gestor</sub>
    </td>
    <td align="center" valign="top">
      <img width="720" height="785" alt="admin-mfa" src="https://github.com/user-attachments/assets/677bc276-bcca-4df9-8c1b-fe26b6e2efb5" />
      <sub>Verificação em duas etapas</sub>
    </td>
  </tr>
</table>

### Painel com indicadores e gráficos

Além do painel do dia que o professor também vê, o gestor tem os indicadores de horário de maior pico, horário mais tranquilo e capacidade do condomínio, e a curva de ocupação por faixa de 30 minutos, com as linhas de limite máximo e de atenção.

<p align="center">
  <img width="1400" height="639" alt="admin-painel-graficos" src="https://github.com/user-attachments/assets/7017d3e5-1261-464e-8d3a-76f5da95292c" />
</p>

Mais abaixo, o gráfico de média de alunos por dia da semana mostra os dias mais movimentados, e um quadro de orientações operacionais indica o que observar nos horários de maior movimento da manhã e da noite.

<p align="center">
  <img width="1400" height="639" alt="admin-dia-da-semana" src="https://github.com/user-attachments/assets/8802859b-5f41-4ec4-b03a-2a0c2f812d39" />
</p>

### Cadastro de professores

Cada professor tem um cartão com nome, usuário de acesso, cor de identificação e botões para editar ou excluir. O acesso é feito por usuário e PIN, e o botão Vincular conta associa o professor a uma conta de login. Nesta imagem, os e-mails foram ocultados.

<p align="center">
<img width="1400" height="639" alt="admin-professores" src="https://github.com/user-attachments/assets/f604e2ee-8cca-45c8-b303-8bc06cccf503" />
</p>

### Ponto e horas

O gestor escolhe o mês e vê o total de horas de cada professor, calculado a partir dos pares de entrada e saída. Entradas sem saída aparecem como pendentes, e o relatório pode ser baixado em Excel.

<p align="center">
  <img width="1400" height="639" alt="admin-ponto" src="https://github.com/user-attachments/assets/33308381-9abe-4e8d-aeaa-be3ce6261903" />
</p>

## Decisões de interface

O trabalho de UX e UI teve como foco o uso real da academia: telas pequenas, mãos ocupadas e pouco tempo para cada registro.

- Botões principais com área de toque de pelo menos 40 px, e botões ainda maiores nos controles de contagem
- Tema claro e escuro, com os cinzas de texto ajustados para manter contraste legível nos dois
- Status sempre indicados por texto e cor, e não só por cor
- Foco de teclado visível, link para pular ao conteúdo e navegação por Tab dentro dos modais, que também fecham com Esc
- Estados de carregamento com esqueleto, telas vazias com orientação e mensagens de erro padronizadas
- Cabeçalho que se adapta a celular, tablet e desktop, escondendo o endereço e o e-mail quando falta espaço
- Animações curtas, desativadas automaticamente para quem usa a opção de reduzir movimento do sistema

## Tecnologias

- React 19 e TypeScript
- Vite 6
- Tailwind CSS 4
- Supabase (banco de dados e autenticação)
- Recharts (gráficos)
- Motion (animações)
- Lucide (ícones)
- Vercel (hospedagem)

## Como rodar localmente

Pré-requisito: Node.js e um projeto criado no Supabase.

```bash
git clone https://github.com/estevamwiu/og-fitness-react.git
cd og-fitness-react
npm install
cp .env.example .env.local
```

Preencha o `.env.local` com os dados do seu projeto Supabase:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Depois, inicie o servidor de desenvolvimento:

```bash
npm run dev
```

O sistema abre em `http://localhost:3000`.

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento na porta 3000 |
| `npm run build` | Gera a versão de produção |
| `npm run preview` | Abre a versão de produção localmente |
| `npm run lint` | Confere os tipos com o TypeScript |

## Estrutura do projeto

```text
src/
  App.tsx                              Controle de sessão, abas e carregamento dos dados
  main.tsx                             Ponto de entrada
  index.css                            Tema claro e escuro e estilos globais
  components/
    Header.tsx                         Cabeçalho, ocupação atual e navegação
    LoginView.tsx                      Login de professor e de gestor
    ManagerMfaView.tsx                 Verificação em duas etapas do gestor
    NextCountReminderBanner.tsx        Lembrete da próxima contagem
    SlotTimeline30Min.tsx              Painel e linha do tempo dos horários
    OccupancyQuickCounter.tsx          Janela de registro de contagem
    ExcelSheetView.tsx                 Planilha de ocupação
    OccupancyAnalyticsView.tsx         Gráficos de ocupação
    StaffManagementView.tsx            Cadastro de professores
    TimeClockView.tsx                  Registro de ponto e relatório de horas
    SettingsModal.tsx                  Configurações da academia
    ui.tsx                             Alerta de erro e modal acessível
  utils/                               Supabase, horários, exportação e alerta sonoro
```

## Publicação e segurança

O projeto é publicado na Vercel. O arquivo `vercel.json` define uma política de segurança de conteúdo (CSP) que limita de onde o navegador pode carregar scripts, estilos e conexões, além de cabeçalhos como `X-Content-Type-Options` e `Permissions-Policy`. Durante o build na Vercel, a configuração falha com uma mensagem explicativa se as variáveis do Supabase não estiverem definidas.

## Autor

William Estevam  
GitHub: [@estevamwiu](https://github.com/estevamwiu)
