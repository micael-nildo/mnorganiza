import React from 'react';

export interface VisualDiagramSpec {
  id: string;
  title: string;
  caption: string;
  svgInner: string;
  viewBox?: string;
}

const DIAGRAM_SPECS: Record<string, VisualDiagramSpec> = {
  'enem-ecologia': {
    id: 'enem-ecologia',
    title: 'Esquema Visual · Eutrofização & Pirâmide de Biomagnificação',
    caption: 'Fluxo de nutrientes → floração → decomposição aeróbica → hipóxia | Poluentes aumentam no topo.',
    viewBox: '0 0 680 220',
    svgInner: `
      <rect x="8" y="8" width="420" height="204" rx="12" fill="#F0FDF4" stroke="#86EFAC" stroke-width="1.5"/>
      <text x="24" y="30" font-size="12" font-weight="700" fill="#166534">CICLO DA EUTROFIZAÇÃO EM CORPOS D'ÁGUA</text>
      <rect x="20" y="44" width="90" height="46" rx="8" fill="#DCFCE7" stroke="#16A34A" stroke-width="1.5"/>
      <text x="65" y="63" text-anchor="middle" font-size="10" font-weight="700" fill="#14532D">1. Excesso N e P</text>
      <text x="65" y="78" text-anchor="middle" font-size="9" fill="#166534">Esgoto/Adubo</text>
      <path d="M112 67 L130 67" stroke="#16A34A" stroke-width="2" marker-end="url(#arr)"/>
      <rect x="132" y="44" width="96" height="46" rx="8" fill="#BBF7D0" stroke="#15803D" stroke-width="1.5"/>
      <text x="180" y="63" text-anchor="middle" font-size="10" font-weight="700" fill="#14532D">2. Floração Algas</text>
      <text x="180" y="78" text-anchor="middle" font-size="9" fill="#166534">Bloqueia a luz</text>
      <path d="M230 67 L248 67" stroke="#D97706" stroke-width="2"/>
      <rect x="250" y="44" width="164" height="46" rx="8" fill="#FEF3C7" stroke="#D97706" stroke-width="1.5"/>
      <text x="332" y="63" text-anchor="middle" font-size="10" font-weight="700" fill="#92400E">3. Bactérias Aeróbicas</text>
      <text x="332" y="78" text-anchor="middle" font-size="9" fill="#B45309">Decompõem e consomem O₂!</text>
      <path d="M332 92 L332 114" stroke="#DC2626" stroke-width="2"/>
      <rect x="20" y="118" width="394" height="78" rx="10" fill="#FEF2F2" stroke="#FCA5A5" stroke-width="1.5"/>
      <text x="217" y="140" text-anchor="middle" font-size="11" font-weight="700" fill="#991B1B">4. Queda Brusca de O₂ (Hipóxia / Anóxia) → Morte de Peixes</text>
      <rect x="38" y="152" width="160" height="30" rx="6" fill="#FFFFFF" stroke="#FECACA"/>
      <text x="118" y="171" text-anchor="middle" font-size="10" font-weight="600" fill="#B91C1C">DBO sobe (demanda O₂)</text>
      <rect x="220" y="152" width="176" height="30" rx="6" fill="#FFFFFF" stroke="#FECACA"/>
      <text x="308" y="171" text-anchor="middle" font-size="10" font-weight="600" fill="#B91C1C">O₂ dissolvido despenca</text>

      <rect x="440" y="8" width="232" height="204" rx="12" fill="#EEF2FF" stroke="#A5B4FC" stroke-width="1.5"/>
      <text x="556" y="30" text-anchor="middle" font-size="11" font-weight="700" fill="#3730A3">MAGNIFICAÇÃO TRÓFICA</text>
      <polygon points="556,44 514,92 598,92" fill="#EF4444" fill-opacity="0.88"/>
      <text x="556" y="84" text-anchor="middle" font-size="8.5" font-weight="700" fill="#FFFFFF">Topo +++ Hg</text>
      <polygon points="514,96 598,96 616,136 496,136" fill="#F59E0B" fill-opacity="0.85"/>
      <text x="556" y="120" text-anchor="middle" font-size="9" font-weight="700" fill="#FFFFFF">Consumidor 2º: ++ Hg</text>
      <polygon points="492,140 620,140 644,182 468,182" fill="#10B981" fill-opacity="0.85"/>
      <text x="556" y="165" text-anchor="middle" font-size="9" font-weight="700" fill="#FFFFFF">Produtores (Algas): + Hg</text>
      <text x="556" y="200" text-anchor="middle" font-size="9" font-weight="600" fill="#4338CA">Energia ↓ 90% | Toxina ↑ no topo</text>
    `,
  },
  'enem-genetica': {
    id: 'enem-genetica',
    title: 'Esquema Visual · Dogma Central & Ação da Vacina de mRNA',
    caption: 'Transcrição no núcleo, tradução no ribossomo e diferença entre Vacina (ativa) e Soro (passiva).',
    viewBox: '0 0 680 220',
    svgInner: `
      <rect x="8" y="8" width="664" height="204" rx="12" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.5"/>
      <rect x="22" y="24" width="160" height="106" rx="12" fill="#EEF2FF" stroke="#6366F1" stroke-width="1.5" stroke-dasharray="4 3"/>
      <text x="102" y="42" text-anchor="middle" font-size="10" font-weight="700" fill="#4338CA">NÚCLEO CELULAR</text>
      <rect x="42" y="54" width="120" height="30" rx="6" fill="#4F46E5"/>
      <text x="102" y="73" text-anchor="middle" font-size="11" font-weight="700" fill="#FFFFFF">DNA (A-T / C-G)</text>
      <text x="102" y="102" text-anchor="middle" font-size="9" font-weight="600" fill="#4338CA">↓ Transcrição (RNA pol.)</text>
      <text x="102" y="118" text-anchor="middle" font-size="9" fill="#6366F1">Splicing: remove íntrons</text>

      <path d="M186 77 L224 77" stroke="#4F46E5" stroke-width="2.5"/>
      <rect x="228" y="48" width="132" height="58" rx="10" fill="#ECFEFF" stroke="#06B6D4" stroke-width="1.5"/>
      <text x="294" y="71" text-anchor="middle" font-size="11" font-weight="700" fill="#155E75">RNAm (A-U / C-G)</text>
      <text x="294" y="90" text-anchor="middle" font-size="9" fill="#0E7490">Códons (trincas universais)</text>

      <path d="M364 77 L402 77" stroke="#06B6D4" stroke-width="2.5"/>
      <rect x="406" y="34" width="122" height="86" rx="10" fill="#ECFDF5" stroke="#10B981" stroke-width="1.5"/>
      <text x="467" y="54" text-anchor="middle" font-size="10" font-weight="700" fill="#065F46">RIBOSSOMO</text>
      <text x="467" y="72" text-anchor="middle" font-size="9" fill="#047857">Tradução c/ RNAt</text>
      <text x="467" y="90" text-anchor="middle" font-size="9" font-weight="700" fill="#065F46">→ Proteína / Antígeno</text>
      <text x="467" y="107" text-anchor="middle" font-size="8.5" fill="#059669">(mRNA não entra no DNA!)</text>

      <path d="M532 77 L556 77" stroke="#10B981" stroke-width="2.5"/>
      <rect x="560" y="42" width="100" height="70" rx="10" fill="#FDF2F8" stroke="#EC4899" stroke-width="1.5"/>
      <text x="610" y="64" text-anchor="middle" font-size="10" font-weight="700" fill="#9D174D">Linfócitos B/T</text>
      <text x="610" y="82" text-anchor="middle" font-size="9" fill="#BE185D">Anticorpos +</text>
      <text x="610" y="97" text-anchor="middle" font-size="9" font-weight="700" fill="#9D174D">Células Memória</text>

      <rect x="22" y="144" width="310" height="54" rx="8" fill="#DCFCE7" stroke="#22C55E"/>
      <text x="34" y="164" font-size="10" font-weight="700" fill="#166534">VACINA = Imunização ATIVA (Preventiva)</text>
      <text x="34" y="182" font-size="9.5" fill="#15803D">Contém Antígeno / mRNA → gera memória imunológica</text>

      <rect x="346" y="144" width="314" height="54" rx="8" fill="#FEF3C7" stroke="#F59E0B"/>
      <text x="358" y="164" font-size="10" font-weight="700" fill="#92400E">SORO = Imunização PASSIVA (Emergencial)</text>
      <text x="358" y="182" font-size="9.5" fill="#B45309">Contém Anticorpos prontos → ação imediata, sem memória</text>
    `,
  },
  'enem-fisiologia': {
    id: 'enem-fisiologia',
    title: 'Esquema Visual · Controle Glicêmico & Ação do ADH no Néfron',
    caption: 'Feedback negativo Insulina × Glucagon no pâncreas/fígado e osmorregulação renal.',
    viewBox: '0 0 680 220',
    svgInner: `
      <rect x="8" y="8" width="340" height="204" rx="12" fill="#FFFBEB" stroke="#FCD34D" stroke-width="1.5"/>
      <text x="178" y="30" text-anchor="middle" font-size="11" font-weight="700" fill="#92400E">HOMEOSTASE DA GLICOSE (PÂNCREAS)</text>
      <rect x="24" y="46" width="142" height="52" rx="8" fill="#FEE2E2" stroke="#EF4444"/>
      <text x="95" y="66" text-anchor="middle" font-size="10" font-weight="700" fill="#991B1B">Glicose ALTA (pós-refeição)</text>
      <text x="95" y="84" text-anchor="middle" font-size="9" fill="#B91C1C">Células β → INSULINA</text>
      <rect x="190" y="46" width="144" height="52" rx="8" fill="#DBEAFE" stroke="#3B82F6"/>
      <text x="262" y="66" text-anchor="middle" font-size="10" font-weight="700" fill="#1E40AF">Glicose BAIXA (jejum)</text>
      <text x="262" y="84" text-anchor="middle" font-size="9" fill="#1D4ED8">Células α → GLUCAGON</text>

      <rect x="24" y="114" width="142" height="80" rx="8" fill="#FFFFFF" stroke="#FCA5A5"/>
      <text x="95" y="135" text-anchor="middle" font-size="9.5" font-weight="700" fill="#991B1B">Glicogênese</text>
      <text x="95" y="153" text-anchor="middle" font-size="9" fill="#475569">Glicose entra nas células</text>
      <text x="95" y="170" text-anchor="middle" font-size="9" fill="#475569">Armazena no fígado</text>
      <text x="95" y="186" text-anchor="middle" font-size="9" font-weight="700" fill="#16A34A">↓ Glicemia normaliza</text>

      <rect x="190" y="114" width="144" height="80" rx="8" fill="#FFFFFF" stroke="#93C5FD"/>
      <text x="262" y="135" text-anchor="middle" font-size="9.5" font-weight="700" fill="#1E40AF">Glicogenólise</text>
      <text x="262" y="153" text-anchor="middle" font-size="9" fill="#475569">Fígado quebra glicogênio</text>
      <text x="262" y="170" text-anchor="middle" font-size="9" fill="#475569">Libera glicose no sangue</text>
      <text x="262" y="186" text-anchor="middle" font-size="9" font-weight="700" fill="#16A34A">↑ Glicemia normaliza</text>

      <rect x="360" y="8" width="312" height="204" rx="12" fill="#EFF6FF" stroke="#93C5FD" stroke-width="1.5"/>
      <text x="516" y="30" text-anchor="middle" font-size="11" font-weight="700" fill="#1E3A8A">HORMÔNIO ADH (VASOPRESSINA)</text>
      <rect x="378" y="46" width="276" height="62" rx="8" fill="#FFFFFF" stroke="#60A5FA"/>
      <text x="392" y="66" font-size="10" font-weight="700" fill="#1D4ED8">Desidratação / Calor → ↑ ADH (Neuro-hipófise)</text>
      <text x="392" y="84" font-size="9.5" fill="#334155">↑ Reabsorção de H₂O no túbulo coletor do néfron</text>
      <text x="392" y="99" font-size="9.5" font-weight="700" fill="#047857">Resultado: Urina CONCENTRADA e menor volume</text>

      <rect x="378" y="122" width="276" height="72" rx="8" fill="#FEF2F2" stroke="#F87171"/>
      <text x="392" y="142" font-size="10" font-weight="700" fill="#B91C1C">Consumo de ÁLCOOL → INIBE o ADH!</text>
      <text x="392" y="160" font-size="9.5" fill="#7F1D1D">↓ Reabsorção de água nos rins</text>
      <text x="392" y="178" font-size="9.5" font-weight="700" fill="#DC2626">Resultado: Urina DILUÍDA e abundante (ressaca)</text>
    `,
  },
  'enem-estequiometria': {
    id: 'enem-estequiometria',
    title: 'Esquema Visual · Ponte Estequiométrica & Curva de Entalpia (Catalisador)',
    caption: 'Pureza atua no reagente, rendimento no produto; catalisador abaixa Ea sem alterar ΔH.',
    viewBox: '0 0 680 220',
    svgInner: `
      <rect x="8" y="8" width="332" height="204" rx="12" fill="#ECFEFF" stroke="#67E8F9" stroke-width="1.5"/>
      <text x="174" y="30" text-anchor="middle" font-size="11" font-weight="700" fill="#155E75">PONTE DA ESTEQUIOMETRIA</text>
      <rect x="24" y="48" width="90" height="52" rx="8" fill="#FFFFFF" stroke="#0891B2"/>
      <text x="69" y="69" text-anchor="middle" font-size="10" font-weight="700" fill="#0E7490">Reagente (g)</text>
      <text x="69" y="87" text-anchor="middle" font-size="8.5" fill="#D97706">× Pureza (%)</text>
      <path d="M116 74 L132 74" stroke="#0891B2" stroke-width="2"/>
      <rect x="134" y="48" width="80" height="52" rx="8" fill="#0891B2"/>
      <text x="174" y="70" text-anchor="middle" font-size="10" font-weight="700" fill="#FFFFFF">Mols (n=m/M)</text>
      <text x="174" y="87" text-anchor="middle" font-size="8.5" fill="#CFFAFE">Proporção eq.</text>
      <path d="M216 74 L232 74" stroke="#0891B2" stroke-width="2"/>
      <rect x="234" y="48" width="90" height="52" rx="8" fill="#FFFFFF" stroke="#059669"/>
      <text x="279" y="69" text-anchor="middle" font-size="10" font-weight="700" fill="#047857">Produto (g)</text>
      <text x="279" y="87" text-anchor="middle" font-size="8.5" fill="#059669">× Rendimento (%)</text>
      <rect x="24" y="120" width="300" height="74" rx="8" fill="#FFFFFF" stroke="#A5F3FC"/>
      <text x="38" y="142" font-size="10" font-weight="700" fill="#0E7490">1 mol (CNTP) = 22,4 L = 6,02 × 10²³ entidades</text>
      <text x="38" y="162" font-size="9.5" fill="#334155">• Exotérmica (ΔH &lt; 0): libera calor (Hprod &lt; Hreag)</text>
      <text x="38" y="180" font-size="9.5" fill="#334155">• Endotérmica (ΔH &gt; 0): absorve calor (Hprod &gt; Hreag)</text>

      <rect x="352" y="8" width="320" height="204" rx="12" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.5"/>
      <text x="512" y="28" text-anchor="middle" font-size="11" font-weight="700" fill="#0F172A">EFEITO DO CATALISADOR (REAÇÃO EXO)</text>
      <line x1="388" y1="42" x2="388" y2="188" stroke="#475569" stroke-width="1.5"/>
      <line x1="388" y1="188" x2="652" y2="188" stroke="#475569" stroke-width="1.5"/>
      <text x="374" y="115" font-size="9" font-weight="700" fill="#475569" transform="rotate(-90 374 115)">Entalpia (H)</text>
      <path d="M402 104 Q482 32 544 156 L640 156" fill="none" stroke="#EF4444" stroke-width="2.5"/>
      <path d="M402 104 Q482 72 544 156" fill="none" stroke="#10B981" stroke-width="2.5" stroke-dasharray="5 3"/>
      <text x="412" y="96" font-size="9" font-weight="700" fill="#334155">Reagentes</text>
      <text x="572" y="148" font-size="9" font-weight="700" fill="#334155">Produtos</text>
      <text x="492" y="54" font-size="9" font-weight="700" fill="#DC2626">Sem catalisador (Ea alta)</text>
      <text x="492" y="92" font-size="9" font-weight="700" fill="#059669">Com catalisador (Ea menor)</text>
      <line x1="598" y1="104" x2="598" y2="156" stroke="#4F46E5" stroke-width="2"/>
      <text x="606" y="133" font-size="9.5" font-weight="700" fill="#4F46E5">ΔH igual!</text>
    `,
  },
  'enem-pilha': {
    id: 'enem-pilha',
    title: 'Esquema Visual · Pilha de Daniell (Macete CRAO) & Micela Anfífila',
    caption: 'Ânodo oxida (polo −, perde massa, libera e⁻) → Cátodo reduz (polo +, ganha massa).',
    viewBox: '0 0 680 220',
    svgInner: `
      <rect x="8" y="8" width="440" height="204" rx="12" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.5"/>
      <text x="228" y="28" text-anchor="middle" font-size="11" font-weight="700" fill="#0F172A">PILHA DE DANIELL · FLUXO DE ELÉTRONS (Ânodo → Cátodo)</text>
      <rect x="40" y="98" width="130" height="96" rx="8" fill="#EFF6FF" stroke="#60A5FA" stroke-width="1.5"/>
      <rect x="82" y="72" width="22" height="92" rx="3" fill="#64748B"/>
      <text x="93" y="64" text-anchor="middle" font-size="10" font-weight="700" fill="#DC2626">Zn (Ânodo −)</text>
      <text x="105" y="182" text-anchor="middle" font-size="9" font-weight="600" fill="#DC2626">OXIDA · Corrói</text>

      <rect x="286" y="98" width="130" height="96" rx="8" fill="#ECFEFF" stroke="#06B6D4" stroke-width="1.5"/>
      <rect x="348" y="72" width="22" height="92" rx="3" fill="#C2410C"/>
      <text x="359" y="64" text-anchor="middle" font-size="10" font-weight="700" fill="#059669">Cu (Cátodo +)</text>
      <text x="351" y="182" text-anchor="middle" font-size="9" font-weight="600" fill="#059669">REDUZ · +Massa</text>

      <path d="M93 72 L93 44 L359 44 L359 72" fill="none" stroke="#4F46E5" stroke-width="2.5"/>
      <rect x="174" y="34" width="106" height="20" rx="10" fill="#4F46E5"/>
      <text x="227" y="48" text-anchor="middle" font-size="9.5" font-weight="700" fill="#FFFFFF">e⁻ → (+1,10 V)</text>

      <path d="M148 124 L148 92 L308 92 L308 124" fill="none" stroke="#F59E0B" stroke-width="8" stroke-linecap="round"/>
      <text x="228" y="84" text-anchor="middle" font-size="9" font-weight="700" fill="#B45309">Ponte Salina (íons)</text>

      <rect x="460" y="8" width="212" height="204" rx="12" fill="#FEFCE8" stroke="#FDE047" stroke-width="1.5"/>
      <text x="566" y="30" text-anchor="middle" font-size="11" font-weight="700" fill="#854D0E">MACETE CRAO + SACRIFÍCIO</text>
      <text x="476" y="58" font-size="10" font-weight="700" fill="#047857">C-R: Cátodo Reduz (+)</text>
      <text x="476" y="78" font-size="10" font-weight="700" fill="#B91C1C">A-O: Ânodo Oxida (−)</text>
      <line x1="474" y1="92" x2="656" y2="92" stroke="#FDE047"/>
      <text x="476" y="114" font-size="10" font-weight="700" fill="#0F172A">Metal de Sacrifício:</text>
      <text x="476" y="132" font-size="9.5" fill="#475569">Escolher MENOR E°red que</text>
      <text x="476" y="147" font-size="9.5" fill="#475569">o metal protegido (ex.: Mg</text>
      <text x="476" y="162" font-size="9.5" fill="#475569">ou Zn protegem o Ferro).</text>
      <text x="476" y="190" font-size="9.5" font-weight="700" fill="#4F46E5">Sabão: Polar (H₂O) + Apolar (Óleo)</text>
    `,
  },
  'enem-eletrodinamica': {
    id: 'enem-eletrodinamica',
    title: 'Esquema Visual · Circuitos Série × Paralelo & Triângulo de Ohm',
    caption: 'Tomadas residenciais usam Paralelo (mesmo U); Chuveiro Inverno diminui R para aumentar P.',
    viewBox: '0 0 680 220',
    svgInner: `
      <rect x="8" y="8" width="214" height="204" rx="12" fill="#EEF2FF" stroke="#A5B4FC" stroke-width="1.5"/>
      <text x="115" y="28" text-anchor="middle" font-size="11" font-weight="700" fill="#3730A3">ASSOCIAÇÃO EM SÉRIE</text>
      <line x1="28" y1="76" x2="54" y2="76" stroke="#3730A3" stroke-width="2"/>
      <rect x="54" y="64" width="44" height="24" rx="4" fill="#FFFFFF" stroke="#4F46E5" stroke-width="2"/>
      <text x="76" y="80" text-anchor="middle" font-size="10" font-weight="700" fill="#3730A3">R₁</text>
      <line x1="98" y1="76" x2="124" y2="76" stroke="#3730A3" stroke-width="2"/>
      <rect x="124" y="64" width="44" height="24" rx="4" fill="#FFFFFF" stroke="#4F46E5" stroke-width="2"/>
      <text x="146" y="80" text-anchor="middle" font-size="10" font-weight="700" fill="#3730A3">R₂</text>
      <line x1="168" y1="76" x2="196" y2="76" stroke="#3730A3" stroke-width="2"/>
      <text x="24" y="122" font-size="10" font-weight="700" fill="#1E1B4B">• Corrente (i) é IGUAL</text>
      <text x="24" y="144" font-size="10" fill="#312E81">• Tensão se divide: U = U₁+U₂</text>
      <text x="24" y="166" font-size="10" font-weight="700" fill="#4338CA">• Req = R₁ + R₂</text>
      <text x="24" y="190" font-size="9" fill="#DC2626">Se 1 queima, tudo apaga!</text>

      <rect x="234" y="8" width="220" height="204" rx="12" fill="#ECFDF5" stroke="#6EE7B7" stroke-width="1.5"/>
      <text x="344" y="28" text-anchor="middle" font-size="11" font-weight="700" fill="#065F46">PARALELO (RESIDÊNCIAS)</text>
      <line x1="258" y1="76" x2="284" y2="76" stroke="#059669" stroke-width="2"/>
      <line x1="284" y1="54" x2="284" y2="98" stroke="#059669" stroke-width="2"/>
      <line x1="284" y1="54" x2="314" y2="54" stroke="#059669" stroke-width="2"/>
      <rect x="314" y="44" width="54" height="20" rx="4" fill="#FFFFFF" stroke="#059669" stroke-width="2"/>
      <text x="341" y="58" text-anchor="middle" font-size="10" font-weight="700" fill="#065F46">R₁</text>
      <line x1="368" y1="54" x2="398" y2="54" stroke="#059669" stroke-width="2"/>
      <line x1="284" y1="98" x2="314" y2="98" stroke="#059669" stroke-width="2"/>
      <rect x="314" y="88" width="54" height="20" rx="4" fill="#FFFFFF" stroke="#059669" stroke-width="2"/>
      <text x="341" y="102" text-anchor="middle" font-size="10" font-weight="700" fill="#065F46">R₂</text>
      <line x1="368" y1="98" x2="398" y2="98" stroke="#059669" stroke-width="2"/>
      <line x1="398" y1="54" x2="398" y2="98" stroke="#059669" stroke-width="2"/>
      <line x1="398" y1="76" x2="424" y2="76" stroke="#059669" stroke-width="2"/>
      <text x="250" y="134" font-size="10" font-weight="700" fill="#064E3B">• Tensão (U) é IGUAL</text>
      <text x="250" y="156" font-size="10" fill="#065F46">• Corrente se divide: i = i₁+i₂</text>
      <text x="250" y="178" font-size="10" font-weight="700" fill="#047857">• Req = (R₁·R₂)/(R₁+R₂)</text>
      <text x="250" y="198" font-size="9" fill="#059669">Ramos independentes!</text>

      <rect x="466" y="8" width="206" height="204" rx="12" fill="#FFF7ED" stroke="#FDBA74" stroke-width="1.5"/>
      <text x="569" y="28" text-anchor="middle" font-size="11" font-weight="700" fill="#9A3412">CHUVEIRO &amp; CONTA (kWh)</text>
      <polygon points="569,44 514,114 624,114" fill="#FFFFFF" stroke="#EA580C" stroke-width="2"/>
      <line x1="542" y1="79" x2="596" y2="79" stroke="#EA580C" stroke-width="1.5"/>
      <line x1="569" y1="79" x2="569" y2="114" stroke="#EA580C" stroke-width="1.5"/>
      <text x="569" y="72" text-anchor="middle" font-size="12" font-weight="800" fill="#9A3412">U</text>
      <text x="546" y="104" text-anchor="middle" font-size="12" font-weight="800" fill="#9A3412">R</text>
      <text x="592" y="104" text-anchor="middle" font-size="12" font-weight="800" fill="#9A3412">i</text>
      <text x="480" y="140" font-size="10" font-weight="700" fill="#9A3412">P = U · i = U² / R</text>
      <text x="480" y="160" font-size="9.5" fill="#7C2D12">Inverno: ↓ R → ↑ P (+quente)</text>
      <text x="480" y="182" font-size="10" font-weight="700" fill="#EA580C">E (kWh) = P(kW) × Δt(h)</text>
    `,
  },
  'enem-ondas': {
    id: 'enem-ondas',
    title: 'Esquema Visual · Anatomia da Onda (v = λ·f) & Curva de Aquecimento',
    caption: 'Na refração a frequência f nunca muda! Calor sensível muda T; calor latente muda fase (patamar).',
    viewBox: '0 0 680 220',
    svgInner: `
      <rect x="8" y="8" width="330" height="204" rx="12" fill="#EEF2FF" stroke="#A5B4FC" stroke-width="1.5"/>
      <text x="173" y="28" text-anchor="middle" font-size="11" font-weight="700" fill="#3730A3">ONDA TRANSVERSAL (v = λ · f)</text>
      <line x1="28" y1="108" x2="318" y2="108" stroke="#94A3B8" stroke-dasharray="4 3"/>
      <path d="M28 108 Q64 42 100 108 T172 108 T244 108 T316 108" fill="none" stroke="#4F46E5" stroke-width="3"/>
      <line x1="64" y1="62" x2="208" y2="62" stroke="#DC2626" stroke-width="1.8"/>
      <text x="136" y="54" text-anchor="middle" font-size="10" font-weight="700" fill="#DC2626">λ (Comprimento de Onda)</text>
      <line x1="100" y1="108" x2="100" y2="75" stroke="#059669" stroke-width="2"/>
      <text x="120" y="96" font-size="9.5" font-weight="700" fill="#059669">A (Amplitude)</text>
      <text x="26" y="168" font-size="9.5" font-weight="700" fill="#1E1B4B">Refração: f = CONSTANTE (só depende da fonte)</text>
      <text x="26" y="188" font-size="9.5" fill="#4338CA">Som = longitudinal (não polariza) | Luz = transversal</text>

      <rect x="350" y="8" width="322" height="204" rx="12" fill="#FFF7ED" stroke="#FDBA74" stroke-width="1.5"/>
      <text x="511" y="28" text-anchor="middle" font-size="11" font-weight="700" fill="#9A3412">CURVA DE AQUECIMENTO (CALORIMETRIA)</text>
      <line x1="384" y1="42" x2="384" y2="182" stroke="#475569" stroke-width="1.5"/>
      <line x1="384" y1="182" x2="652" y2="182" stroke="#475569" stroke-width="1.5"/>
      <polyline points="390,174 436,136 500,136 560,76 626,76 650,52" fill="none" stroke="#EA580C" stroke-width="3"/>
      <text x="468" y="128" text-anchor="middle" font-size="9" font-weight="700" fill="#0284C7">Fusão (Q = m·L)</text>
      <text x="593" y="68" text-anchor="middle" font-size="9" font-weight="700" fill="#0284C7">Ebulição (Q = m·L)</text>
      <text x="530" y="114" font-size="9" font-weight="700" fill="#C2410C">Líquido (Q = m·c·ΔT)</text>
      <text x="518" y="200" text-anchor="middle" font-size="9.5" font-weight="600" fill="#9A3412">Subida = Sensível (muda T) | Patamar = Latente (muda estado)</text>
    `,
  },
  'enem-escalas': {
    id: 'enem-escalas',
    title: 'Esquema Visual · Escala Linear (E), Área (E²) e Volume (E³) + Mediana',
    caption: 'Atenção máxima na TRI: área eleva a escala ao quadrado e volume eleva ao cubo!',
    viewBox: '0 0 680 210',
    svgInner: `
      <rect x="8" y="8" width="420" height="194" rx="12" fill="#F5F3FF" stroke="#C4B5FD" stroke-width="1.5"/>
      <text x="218" y="28" text-anchor="middle" font-size="11" font-weight="700" fill="#5B21B6">ESCALAS NO ENEM (EXEMPLO 1 : 10)</text>
      <rect x="26" y="48" width="114" height="136" rx="8" fill="#FFFFFF" stroke="#8B5CF6"/>
      <text x="83" y="68" text-anchor="middle" font-size="10" font-weight="700" fill="#6D28D9">1D · Comprimento</text>
      <line x1="46" y1="100" x2="120" y2="100" stroke="#7C3AED" stroke-width="4"/>
      <text x="83" y="128" text-anchor="middle" font-size="12" font-weight="800" fill="#4C1D95">E = 1 : 10</text>
      <text x="83" y="150" text-anchor="middle" font-size="9" fill="#64748B">d / D = 1 / 10</text>

      <rect x="158" y="48" width="120" height="136" rx="8" fill="#FFFFFF" stroke="#8B5CF6"/>
      <text x="218" y="68" text-anchor="middle" font-size="10" font-weight="700" fill="#6D28D9">2D · Área</text>
      <rect x="192" y="82" width="52" height="36" fill="#DDD6FE" stroke="#7C3AED" stroke-width="2"/>
      <text x="218" y="138" text-anchor="middle" font-size="12" font-weight="800" fill="#4C1D95">E² = 1 : 100</text>
      <text x="218" y="158" text-anchor="middle" font-size="9" fill="#64748B">10² = 100 vezes</text>

      <rect x="296" y="48" width="118" height="136" rx="8" fill="#FFFFFF" stroke="#8B5CF6"/>
      <text x="355" y="68" text-anchor="middle" font-size="10" font-weight="700" fill="#6D28D9">3D · Volume</text>
      <rect x="330" y="86" width="38" height="32" fill="#C4B5FD" stroke="#6D28D9" stroke-width="2"/>
      <polygon points="330,86 344,76 382,76 368,86" fill="#EDE9FE" stroke="#6D28D9" stroke-width="1.5"/>
      <polygon points="368,86 382,76 382,108 368,118" fill="#A78BFA" stroke="#6D28D9" stroke-width="1.5"/>
      <text x="355" y="138" text-anchor="middle" font-size="12" font-weight="800" fill="#4C1D95">E³ = 1 : 1.000</text>
      <text x="355" y="158" text-anchor="middle" font-size="9" fill="#64748B">10³ = 1.000 vezes</text>

      <rect x="440" y="8" width="232" height="194" rx="12" fill="#ECFDF5" stroke="#6EE7B7" stroke-width="1.5"/>
      <text x="556" y="28" text-anchor="middle" font-size="11" font-weight="700" fill="#065F46">ESTATÍSTICA · MEDIANA</text>
      <text x="458" y="54" font-size="10" font-weight="700" fill="#047857">1º Passo: ORDENAR SEMPRE!</text>
      <rect x="456" y="66" width="28" height="24" rx="4" fill="#FFFFFF" stroke="#10B981"/><text x="470" y="82" text-anchor="middle" font-size="10">95</text>
      <rect x="488" y="66" width="28" height="24" rx="4" fill="#FFFFFF" stroke="#10B981"/><text x="502" y="82" text-anchor="middle" font-size="10">105</text>
      <rect x="520" y="66" width="32" height="24" rx="4" fill="#10B981"/><text x="536" y="82" text-anchor="middle" font-size="10" font-weight="700" fill="#FFF">110</text>
      <rect x="556" y="66" width="32" height="24" rx="4" fill="#10B981"/><text x="572" y="82" text-anchor="middle" font-size="10" font-weight="700" fill="#FFF">120</text>
      <rect x="592" y="66" width="28" height="24" rx="4" fill="#FFFFFF" stroke="#10B981"/><text x="606" y="82" text-anchor="middle" font-size="10">140</text>
      <rect x="624" y="66" width="32" height="24" rx="4" fill="#FFFFFF" stroke="#10B981"/><text x="640" y="82" text-anchor="middle" font-size="10">150</text>
      <text x="556" y="114" text-anchor="middle" font-size="10" font-weight="700" fill="#065F46">n par → (110 + 120) / 2 = 115</text>
      <text x="458" y="144" font-size="9.5" fill="#064E3B">• Menor Desvio Padrão =</text>
      <text x="458" y="160" font-size="9.5" font-weight="700" fill="#047857">  mais regular / homogêneo!</text>
      <text x="458" y="182" font-size="9.5" fill="#064E3B">• +20% e −20% = 1,2×0,8 = −4%</text>
    `,
  },
  'enem-geometria': {
    id: 'enem-geometria',
    title: 'Esquema Visual · Sólidos Geométricos & Vértice da Parábola (Máximo)',
    caption: 'Sólido com ponta divide por 3 (Cone/Pirâmide); Xv = quantidade ótima, Yv = lucro máximo.',
    viewBox: '0 0 680 210',
    svgInner: `
      <rect x="8" y="8" width="360" height="194" rx="12" fill="#EEF2FF" stroke="#A5B4FC" stroke-width="1.5"/>
      <text x="188" y="28" text-anchor="middle" font-size="11" font-weight="700" fill="#3730A3">VOLUMES CAMPEÕES (1 m³ = 1.000 L)</text>
      <ellipse cx="74" cy="64" rx="34" ry="10" fill="#C7D2FE" stroke="#4F46E5" stroke-width="2"/>
      <line x1="40" y1="64" x2="40" y2="128" stroke="#4F46E5" stroke-width="2"/>
      <line x1="108" y1="64" x2="108" y2="128" stroke="#4F46E5" stroke-width="2"/>
      <ellipse cx="74" cy="128" rx="34" ry="10" fill="#E0E7FF" stroke="#4F46E5" stroke-width="2"/>
      <text x="74" y="156" text-anchor="middle" font-size="10" font-weight="700" fill="#312E81">Cilindro</text>
      <text x="74" y="172" text-anchor="middle" font-size="9.5" fill="#4338CA">V = π·R²·h</text>

      <polygon points="188,52 154,128 222,128" fill="#DDD6FE" stroke="#7C3AED" stroke-width="2"/>
      <ellipse cx="188" cy="128" rx="34" ry="9" fill="#EDE9FE" stroke="#7C3AED" stroke-width="2"/>
      <text x="188" y="156" text-anchor="middle" font-size="10" font-weight="700" fill="#5B21B6">Cone (÷3)</text>
      <text x="188" y="172" text-anchor="middle" font-size="9.5" fill="#6D28D9">V = π·R²·h / 3</text>

      <circle cx="304" cy="92" r="36" fill="#CCFBF1" stroke="#0D9488" stroke-width="2"/>
      <ellipse cx="304" cy="92" rx="36" ry="11" fill="none" stroke="#0D9488" stroke-dasharray="4 3"/>
      <text x="304" y="156" text-anchor="middle" font-size="10" font-weight="700" fill="#115E59">Esfera</text>
      <text x="304" y="172" text-anchor="middle" font-size="9.5" fill="#0F766E">V = 4/3·π·R³</text>

      <rect x="380" y="8" width="292" height="194" rx="12" fill="#FDF2F8" stroke="#F9A8D4" stroke-width="1.5"/>
      <text x="526" y="28" text-anchor="middle" font-size="11" font-weight="700" fill="#9D174D">FUNÇÃO QUADRÁTICA (a &lt; 0)</text>
      <line x1="416" y1="46" x2="416" y2="168" stroke="#64748B" stroke-width="1.5"/>
      <line x1="406" y1="158" x2="646" y2="158" stroke="#64748B" stroke-width="1.5"/>
      <path d="M430 164 Q526 20 622 164" fill="none" stroke="#DB2777" stroke-width="3"/>
      <circle cx="526" cy="92" r="5" fill="#BE185D"/>
      <line x1="526" y1="92" x2="526" y2="158" stroke="#BE185D" stroke-dasharray="4 3"/>
      <line x1="416" y1="92" x2="526" y2="92" stroke="#BE185D" stroke-dasharray="4 3"/>
      <text x="536" y="84" font-size="10" font-weight="700" fill="#9D174D">Vértice (Xv, Yv)</text>
      <text x="526" y="182" text-anchor="middle" font-size="9.5" font-weight="700" fill="#831843">Xv = -b/2a (ótimo) | Yv = -Δ/4a (máx.)</text>
    `,
  },
  'enem-historia': {
    id: 'enem-historia',
    title: 'Esquema Visual · Linha do Tempo Brasil & 3 Contratualistas',
    caption: 'Eixos campeões de Humanas: Era Vargas, Ditadura/CF-88, Contratualismo e Toyotismo.',
    viewBox: '0 0 680 210',
    svgInner: `
      <rect x="8" y="8" width="664" height="92" rx="12" fill="#FFFBEB" stroke="#FCD34D" stroke-width="1.5"/>
      <text x="24" y="28" font-size="11" font-weight="700" fill="#92400E">LINHA DO TEMPO — HISTÓRIA DO BRASIL NO ENEM</text>
      <line x1="34" y1="62" x2="646" y2="62" stroke="#D97706" stroke-width="3"/>
      <circle cx="70" cy="62" r="6" fill="#D97706"/><text x="70" y="50" text-anchor="middle" font-size="9" font-weight="700" fill="#78350F">1500–1822</text><text x="70" y="82" text-anchor="middle" font-size="8.5" fill="#92400E">Colônia/Escravidão</text>
      <circle cx="206" cy="62" r="6" fill="#D97706"/><text x="206" y="50" text-anchor="middle" font-size="9" font-weight="700" fill="#78350F">1889–1930</text><text x="206" y="82" text-anchor="middle" font-size="8.5" fill="#92400E">Rep. Oligárquica</text>
      <circle cx="348" cy="62" r="6" fill="#EA580C"/><text x="348" y="50" text-anchor="middle" font-size="9" font-weight="700" fill="#9A3412">1930–1945</text><text x="348" y="82" text-anchor="middle" font-size="8.5" font-weight="700" fill="#9A3412">Era Vargas (CLT/DIP)</text>
      <circle cx="490" cy="62" r="6" fill="#DC2626"/><text x="490" y="50" text-anchor="middle" font-size="9" font-weight="700" fill="#991B1B">1964–1985</text><text x="490" y="82" text-anchor="middle" font-size="8.5" fill="#991B1B">Ditadura (AI-5)</text>
      <circle cx="614" cy="62" r="6" fill="#059669"/><text x="614" y="50" text-anchor="middle" font-size="9" font-weight="700" fill="#065F46">1988</text><text x="614" y="82" text-anchor="middle" font-size="8.5" font-weight="700" fill="#065F46">CF Cidadã</text>

      <rect x="8" y="110" width="214" height="92" rx="10" fill="#F1F5F9" stroke="#94A3B8"/>
      <text x="115" y="130" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0F172A">Thomas HOBBES</text>
      <text x="115" y="150" text-anchor="middle" font-size="9.5" fill="#334155">"Homem lobo do homem"</text>
      <text x="115" y="168" text-anchor="middle" font-size="9.5" font-weight="700" fill="#DC2626">Estado Absoluto (Leviatã)</text>
      <text x="115" y="186" text-anchor="middle" font-size="9" fill="#64748B">Garantir paz e segurança</text>

      <rect x="233" y="110" width="214" height="92" rx="10" fill="#EFF6FF" stroke="#93C5FD"/>
      <text x="340" y="130" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1E3A8A">John LOCKE</text>
      <text x="340" y="150" text-anchor="middle" font-size="9.5" fill="#1E40AF">Liberalismo Político</text>
      <text x="340" y="168" text-anchor="middle" font-size="9.5" font-weight="700" fill="#2563EB">Direitos Naturais</text>
      <text x="340" y="186" text-anchor="middle" font-size="9" fill="#3B82F6">Vida, Liberdade e Propriedade</text>

      <rect x="458" y="110" width="214" height="92" rx="10" fill="#ECFDF5" stroke="#6EE7B7"/>
      <text x="565" y="130" text-anchor="middle" font-size="10.5" font-weight="700" fill="#065F46">J.-J. ROUSSEAU</text>
      <text x="565" y="150" text-anchor="middle" font-size="9.5" fill="#047857">"Bom selvagem"</text>
      <text x="565" y="168" text-anchor="middle" font-size="9.5" font-weight="700" fill="#059669">Soberania Popular</text>
      <text x="565" y="186" text-anchor="middle" font-size="9" fill="#10B981">Vontade Geral (Democracia)</text>
    `,
  },
  'enem-linguagens': {
    id: 'enem-linguagens',
    title: 'Esquema Visual · 6 Funções da Linguagem (Diagrama de Jakobson)',
    caption: 'Cada elemento da comunicação define uma função predominante no texto.',
    viewBox: '0 0 680 210',
    svgInner: `
      <rect x="8" y="8" width="664" height="194" rx="12" fill="#F0F9FF" stroke="#7DD3FC" stroke-width="1.5"/>
      <text x="340" y="28" text-anchor="middle" font-size="11" font-weight="700" fill="#0369A1">OS 6 ELEMENTOS E AS 6 FUNÇÕES DA LINGUAGEM</text>

      <rect x="240" y="42" width="200" height="36" rx="8" fill="#FFFFFF" stroke="#0284C7" stroke-width="1.5"/>
      <text x="340" y="57" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0369A1">CONTEXTO / REFERENTE</text>
      <text x="340" y="71" text-anchor="middle" font-size="9" fill="#0284C7">→ Função REFERENCIAL (Notícia)</text>

      <rect x="26" y="92" width="166" height="44" rx="8" fill="#FDF2F8" stroke="#EC4899" stroke-width="1.5"/>
      <text x="109" y="110" text-anchor="middle" font-size="10" font-weight="700" fill="#9D174D">EMISSOR (Eu)</text>
      <text x="109" y="126" text-anchor="middle" font-size="9" fill="#BE185D">→ Função EMOTIVA</text>

      <rect x="240" y="92" width="200" height="44" rx="8" fill="#EEF2FF" stroke="#6366F1" stroke-width="1.5"/>
      <text x="340" y="110" text-anchor="middle" font-size="10" font-weight="700" fill="#3730A3">MENSAGEM (Forma)</text>
      <text x="340" y="126" text-anchor="middle" font-size="9" fill="#4F46E5">→ Função POÉTICA (Arte/Ritmo)</text>

      <rect x="488" y="92" width="166" height="44" rx="8" fill="#FEF3C7" stroke="#F59E0B" stroke-width="1.5"/>
      <text x="571" y="110" text-anchor="middle" font-size="10" font-weight="700" fill="#92400E">RECEPTOR (Você)</text>
      <text x="571" y="126" text-anchor="middle" font-size="9" fill="#B45309">→ APELATIVA (Propaganda)</text>

      <path d="M194 114 L238 114 M442 114 L486 114" stroke="#0284C7" stroke-width="2"/>

      <rect x="92" y="150" width="234" height="38" rx="8" fill="#ECFDF5" stroke="#10B981" stroke-width="1.5"/>
      <text x="209" y="166" text-anchor="middle" font-size="9.5" font-weight="700" fill="#065F46">CANAL ("Alô? Tá ouvindo?")</text>
      <text x="209" y="180" text-anchor="middle" font-size="9" fill="#047857">→ Função FÁTICA (testa contato)</text>

      <rect x="354" y="150" width="234" height="38" rx="8" fill="#F5F3FF" stroke="#8B5CF6" stroke-width="1.5"/>
      <text x="471" y="166" text-anchor="middle" font-size="9.5" font-weight="700" fill="#5B21B6">CÓDIGO (Dicionário / Gramática)</text>
      <text x="471" y="180" text-anchor="middle" font-size="9" fill="#6D28D9">→ METALINGUÍSTICA (código explica código)</text>
    `,
  },
  'enem-redacao': {
    id: 'enem-redacao',
    title: 'Esquema Visual · Planta da Redação Nota 1000 (4 Parágrafos + C5)',
    caption: 'Arquitetura exata de 28–30 linhas com projeto de texto estratégico e 5/5 elementos na Conclusão.',
    viewBox: '0 0 680 210',
    svgInner: `
      <rect x="8" y="8" width="154" height="194" rx="10" fill="#EEF2FF" stroke="#818CF8" stroke-width="1.5"/>
      <text x="85" y="28" text-anchor="middle" font-size="10.5" font-weight="700" fill="#3730A3">1. INTRODUÇÃO</text>
      <text x="85" y="44" text-anchor="middle" font-size="9" fill="#4F46E5">6 a 7 linhas</text>
      <text x="20" y="70" font-size="9.5" font-weight="700" fill="#1E1B4B">• Repertório inicial</text>
      <text x="20" y="94" font-size="9.5" fill="#312E81">• Conexão ao tema</text>
      <text x="20" y="118" font-size="9.5" font-weight="700" fill="#4338CA">• Tese com 2 causas:</text>
      <text x="20" y="138" font-size="9" fill="#4F46E5">  Causa 1 → D1</text>
      <text x="20" y="156" font-size="9" fill="#4F46E5">  Causa 2 → D2</text>

      <rect x="174" y="8" width="154" height="194" rx="10" fill="#ECFDF5" stroke="#6EE7B7" stroke-width="1.5"/>
      <text x="251" y="28" text-anchor="middle" font-size="10.5" font-weight="700" fill="#065F46">2. DESENV. 1 (D1)</text>
      <text x="251" y="44" text-anchor="middle" font-size="9" fill="#059669">7 a 8 linhas</text>
      <text x="186" y="70" font-size="9.5" font-weight="700" fill="#064E3B">• "Sob essa ótica,"</text>
      <text x="186" y="94" font-size="9.5" fill="#065F46">• Tópico frasal (Causa 1)</text>
      <text x="186" y="118" font-size="9.5" fill="#065F46">• Repertório produtivo</text>
      <text x="186" y="142" font-size="9.5" fill="#065F46">• Argumentação autoral</text>
      <text x="186" y="166" font-size="9.5" fill="#047857">• Fechamento crítico</text>

      <rect x="340" y="8" width="154" height="194" rx="10" fill="#FEFCE8" stroke="#FDE047" stroke-width="1.5"/>
      <text x="417" y="28" text-anchor="middle" font-size="10.5" font-weight="700" fill="#854D0E">3. DESENV. 2 (D2)</text>
      <text x="417" y="44" text-anchor="middle" font-size="9" fill="#CA8A04">7 a 8 linhas</text>
      <text x="352" y="70" font-size="9.5" font-weight="700" fill="#713F12">• "Ademais," (C4!)</text>
      <text x="352" y="94" font-size="9.5" fill="#854D0E">• Tópico frasal (Causa 2)</text>
      <text x="352" y="118" font-size="9.5" fill="#854D0E">• Repertório produtivo</text>
      <text x="352" y="142" font-size="9.5" fill="#854D0E">• Consequência social</text>
      <text x="352" y="166" font-size="9.5" fill="#A16207">• Fechamento crítico</text>

      <rect x="506" y="8" width="166" height="194" rx="10" fill="#FDF2F8" stroke="#F472B6" stroke-width="1.5"/>
      <text x="589" y="28" text-anchor="middle" font-size="10.5" font-weight="700" fill="#9D174D">4. CONCLUSÃO (C5)</text>
      <text x="589" y="44" text-anchor="middle" font-size="9" fill="#DB2777">"Portanto," · 5 Elementos</text>
      <text x="518" y="70" font-size="9.5" font-weight="700" fill="#831843">1. Agente (Quem?)</text>
      <text x="518" y="92" font-size="9.5" font-weight="700" fill="#831843">2. Ação (O quê?)</text>
      <text x="518" y="114" font-size="9.5" font-weight="700" fill="#831843">3. Meio ("por meio de")</text>
      <text x="518" y="136" font-size="9.5" font-weight="700" fill="#831843">4. Finalidade ("a fim de")</text>
      <text x="518" y="158" font-size="9.5" font-weight="700" fill="#BE185D">5. Detalhamento (+info)</text>
      <text x="518" y="184" font-size="9" font-weight="700" fill="#059669">5/5 = 200 pts na C5!</text>
    `,
  },

  /* ================= CONCURSOS VISUAL DIAGRAMS ================= */
  'conc-crase-fluxo': {
    id: 'conc-crase-fluxo',
    title: 'Esquema Visual · Fluxograma de Decisão da Crase & Partícula SE',
    caption: 'Aplique o teste do "AO" antes de palavras femininas e verifique os casos proibidos.',
    viewBox: '0 0 680 200',
    svgInner: `
      <rect x="8" y="8" width="420" height="184" rx="12" fill="#EFF6FF" stroke="#93C5FD" stroke-width="1.5"/>
      <text x="218" y="28" text-anchor="middle" font-size="11" font-weight="700" fill="#1E3A8A">FLUXOGRAMA RÁPIDO DA CRASE (À)</text>
      <rect x="24" y="44" width="124" height="44" rx="8" fill="#1D4ED8"/>
      <text x="86" y="63" text-anchor="middle" font-size="9.5" font-weight="700" fill="#FFF">Palavra seguinte</text>
      <text x="86" y="78" text-anchor="middle" font-size="9.5" font-weight="700" fill="#FFF">é FEMININA?</text>
      <path d="M150 66 L176 66" stroke="#1D4ED8" stroke-width="2"/>
      <rect x="178" y="44" width="114" height="44" rx="8" fill="#FFFFFF" stroke="#2563EB"/>
      <text x="235" y="63" text-anchor="middle" font-size="9.5" font-weight="700" fill="#1E40AF">Troque por MASC.</text>
      <text x="235" y="78" text-anchor="middle" font-size="9" fill="#3B82F6">Virou "AO"?</text>
      <path d="M294 66 L316 66" stroke="#059669" stroke-width="2"/>
      <rect x="318" y="44" width="96" height="44" rx="8" fill="#10B981"/>
      <text x="366" y="64" text-anchor="middle" font-size="10" font-weight="700" fill="#FFF">SIM → USA</text>
      <text x="366" y="79" text-anchor="middle" font-size="10" font-weight="700" fill="#FFF">CRASE (À)!</text>
      <rect x="24" y="106" width="390" height="72" rx="8" fill="#FEF2F2" stroke="#FCA5A5"/>
      <text x="38" y="126" font-size="10" font-weight="700" fill="#991B1B">PROIBIDA A CRASE ANTES DE:</text>
      <text x="38" y="144" font-size="9.5" fill="#7F1D1D">✗ Verbos ("a partir") · ✗ Masculinas ("a prazo") · ✗ Repetidas ("dia a dia")</text>
      <text x="38" y="162" font-size="9.5" fill="#7F1D1D">✗ "a" no singular antes de plural ("a pessoas") · ✗ Pronomes pessoais</text>

      <rect x="440" y="8" width="232" height="184" rx="12" fill="#ECFDF5" stroke="#6EE7B7" stroke-width="1.5"/>
      <text x="556" y="28" text-anchor="middle" font-size="11" font-weight="700" fill="#065F46">CONCORDÂNCIA COM "SE"</text>
      <rect x="456" y="46" width="200" height="58" rx="8" fill="#FFFFFF" stroke="#10B981"/>
      <text x="468" y="65" font-size="10" font-weight="700" fill="#047857">VTD + SE (Passiva)</text>
      <text x="468" y="81" font-size="9.5" fill="#334155">CONCORDA com o sujeito:</text>
      <text x="468" y="95" font-size="9.5" font-weight="700" fill="#059669">"Vendem-se casas"</text>
      <rect x="456" y="116" width="200" height="60" rx="8" fill="#FFFFFF" stroke="#F59E0B"/>
      <text x="468" y="135" font-size="10" font-weight="700" fill="#B45309">VTI + SE (Indeterminação)</text>
      <text x="468" y="151" font-size="9.5" fill="#334155">SEMPRE NO SINGULAR:</text>
      <text x="468" y="166" font-size="9.5" font-weight="700" fill="#D97706">"Precisa-se de técnicos"</text>
    `,
  },
  'conc-const-limpe': {
    id: 'conc-const-limpe',
    title: 'Esquema Visual · Art. 37 (LIMPE) & Inviolabilidade de Domicílio (Art. 5º)',
    caption: 'Os 5 princípios constitucionais expressos + regras exatas de entrada em residência.',
    viewBox: '0 0 680 200',
    svgInner: `
      <rect x="8" y="8" width="664" height="86" rx="12" fill="#EEF2FF" stroke="#818CF8" stroke-width="1.5"/>
      <text x="24" y="28" font-size="11" font-weight="700" fill="#3730A3">ART. 37 CF/88 · PRINCÍPIOS EXPRESSOS DA ADMINISTRAÇÃO (L · I · M · P · E)</text>
      <rect x="22" y="40" width="120" height="42" rx="8" fill="#4F46E5"/><text x="82" y="59" text-anchor="middle" font-size="11" font-weight="800" fill="#FFF">Legalidade</text><text x="82" y="73" text-anchor="middle" font-size="8.5" fill="#E0E7FF">Só faz o que a lei manda</text>
      <rect x="150" y="40" width="122" height="42" rx="8" fill="#6366F1"/><text x="211" y="59" text-anchor="middle" font-size="11" font-weight="800" fill="#FFF">Impessoalidade</text><text x="211" y="73" text-anchor="middle" font-size="8.5" fill="#E0E7FF">Sem promoção pessoal</text>
      <rect x="280" y="40" width="120" height="42" rx="8" fill="#7C3AED"/><text x="340" y="59" text-anchor="middle" font-size="11" font-weight="800" fill="#FFF">Moralidade</text><text x="340" y="73" text-anchor="middle" font-size="8.5" fill="#EDE9FE">Ética e probidade</text>
      <rect x="408" y="40" width="122" height="42" rx="8" fill="#0284C7"/><text x="469" y="59" text-anchor="middle" font-size="11" font-weight="800" fill="#FFF">Publicidade</text><text x="469" y="73" text-anchor="middle" font-size="8.5" fill="#E0F2FE">Transparência oficial</text>
      <rect x="538" y="40" width="120" height="42" rx="8" fill="#059669"/><text x="598" y="59" text-anchor="middle" font-size="11" font-weight="800" fill="#FFF">Eficiência</text><text x="598" y="73" text-anchor="middle" font-size="8.5" fill="#D1FAE5">EC 19/98 · Resultados</text>

      <rect x="8" y="106" width="328" height="86" rx="12" fill="#ECFDF5" stroke="#6EE7B7"/>
      <text x="24" y="126" font-size="10.5" font-weight="700" fill="#065F46">DOMICÍLIO — ENTRAR SEM CONSENTIMENTO:</text>
      <text x="24" y="146" font-size="9.5" fill="#064E3B">• DIA ou NOITE: Flagrante · Desastre · Socorro</text>
      <text x="24" y="166" font-size="9.5" font-weight="700" fill="#DC2626">• SOMENTE DE DIA: Determinação Judicial!</text>

      <rect x="348" y="106" width="324" height="86" rx="12" fill="#FFFBEB" stroke="#FCD34D"/>
      <text x="364" y="126" font-size="10.5" font-weight="700" fill="#92400E">ACUMULAÇÃO PERMITIDA (HORÁRIOS COMPAT.):</text>
      <text x="364" y="146" font-size="9.5" fill="#78350F">1) 2 de Professor · 2) 1 Prof. + 1 Técnico/Científico</text>
      <text x="364" y="166" font-size="9.5" fill="#78350F">3) 2 privativos de Saúde (profissões regulamentadas)</text>
    `,
  },
  'conc-adm-atos': {
    id: 'conc-adm-atos',
    title: 'Esquema Visual · Atos Administrativos (COFIFOMO) & Anulação × Revogação',
    caption: 'Súmula 473 STF: Judiciário só ANULA (legalidade), nunca REVOGA mérito administrativo.',
    viewBox: '0 0 680 200',
    svgInner: `
      <rect x="8" y="8" width="320" height="184" rx="12" fill="#F5F3FF" stroke="#C4B5FD" stroke-width="1.5"/>
      <text x="168" y="28" text-anchor="middle" font-size="11" font-weight="700" fill="#5B21B6">5 ELEMENTOS DO ATO (CO-FI-FO-M-O)</text>
      <rect x="24" y="42" width="288" height="62" rx="8" fill="#FFFFFF" stroke="#8B5CF6"/>
      <text x="36" y="60" font-size="10" font-weight="700" fill="#4C1D95">VINCULADOS (CO · FI · FO):</text>
      <text x="36" y="78" font-size="9.5" fill="#475569">Competência · Finalidade · Forma</text>
      <text x="36" y="94" font-size="9" fill="#6D28D9">Regra: não admitem discricionariedade</text>
      <rect x="24" y="114" width="288" height="62" rx="8" fill="#EDE9FE" stroke="#7C3AED"/>
      <text x="36" y="132" font-size="10" font-weight="700" fill="#5B21B6">MÉRITO ADMINISTRATIVO (M · O):</text>
      <text x="36" y="150" font-size="9.5" fill="#4C1D95">Motivo + Objeto (Conveniência e Oportunidade)</text>
      <text x="36" y="166" font-size="9" fill="#6D28D9">Atributos: P-A-T-I (Presunção, Autoexec., Tip., Imp.)</text>

      <rect x="340" y="8" width="332" height="184" rx="12" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.5"/>
      <text x="506" y="28" text-anchor="middle" font-size="11" font-weight="700" fill="#0F172A">EXTINÇÃO · ANULAÇÃO × REVOGAÇÃO</text>
      <rect x="354" y="42" width="148" height="134" rx="8" fill="#FEF2F2" stroke="#FCA5A5"/>
      <text x="428" y="62" text-anchor="middle" font-size="10.5" font-weight="700" fill="#991B1B">ANULAÇÃO</text>
      <text x="366" y="84" font-size="9.5" fill="#7F1D1D">• Ato ILEGAL</text>
      <text x="366" y="104" font-size="9.5" font-weight="700" fill="#DC2626">• Efeito EX TUNC</text>
      <text x="366" y="120" font-size="8.5" fill="#991B1B">  (retroage à origem)</text>
      <text x="366" y="142" font-size="9.5" fill="#7F1D1D">• Quem faz: Adm.</text>
      <text x="366" y="158" font-size="9.5" font-weight="700" fill="#991B1B">  OU Judiciário</text>

      <rect x="512" y="42" width="148" height="134" rx="8" fill="#ECFDF5" stroke="#6EE7B7"/>
      <text x="586" y="62" text-anchor="middle" font-size="10.5" font-weight="700" fill="#065F46">REVOGAÇÃO</text>
      <text x="524" y="84" font-size="9.5" fill="#064E3B">• Ato LEGAL (Mérito)</text>
      <text x="524" y="104" font-size="9.5" font-weight="700" fill="#059669">• Efeito EX NUNC</text>
      <text x="524" y="120" font-size="8.5" fill="#065F46">  (não retroage)</text>
      <text x="524" y="142" font-size="9.5" fill="#064E3B">• Quem faz:</text>
      <text x="524" y="158" font-size="9.5" font-weight="700" fill="#047857">  SÓ Administração!</text>
    `,
  },
  'conc-rlm-logica': {
    id: 'conc-rlm-logica',
    title: 'Esquema Visual · Condicional (P → Q), Negação MANÉ & Equivalências',
    caption: 'Domine 70% das questões de RLM em bancas com apenas estas 3 transformações.',
    viewBox: '0 0 680 200',
    svgInner: `
      <rect x="8" y="8" width="664" height="184" rx="12" fill="#EEF2FF" stroke="#A5B4FC" stroke-width="1.5"/>
      <rect x="234" y="20" width="212" height="44" rx="10" fill="#4F46E5"/>
      <text x="340" y="39" text-anchor="middle" font-size="12" font-weight="800" fill="#FFF">Se P, então Q (P → Q)</text>
      <text x="340" y="55" text-anchor="middle" font-size="9" fill="#E0E7FF">Só é FALSA quando V → F (Vera Fischer)</text>

      <rect x="24" y="82" width="200" height="96" rx="10" fill="#FEF2F2" stroke="#F87171" stroke-width="1.5"/>
      <text x="124" y="102" text-anchor="middle" font-size="10.5" font-weight="700" fill="#991B1B">NEGAÇÃO ~(P → Q)</text>
      <text x="124" y="126" text-anchor="middle" font-size="13" font-weight="800" fill="#DC2626">P ∧ ~Q</text>
      <text x="124" y="146" text-anchor="middle" font-size="9.5" font-weight="700" fill="#7F1D1D">Regra do MANÉ:</text>
      <text x="124" y="164" text-anchor="middle" font-size="9" fill="#991B1B">MAntém 1ª E NEga 2ª</text>

      <rect x="240" y="82" width="200" height="96" rx="10" fill="#ECFDF5" stroke="#34D399" stroke-width="1.5"/>
      <text x="340" y="102" text-anchor="middle" font-size="10.5" font-weight="700" fill="#065F46">EQUIVALÊNCIA 1 (Contra+)</text>
      <text x="340" y="126" text-anchor="middle" font-size="13" font-weight="800" fill="#059669">~Q → ~P</text>
      <text x="340" y="146" text-anchor="middle" font-size="9.5" font-weight="700" fill="#064E3B">Inverte e Nega Tudo!</text>
      <text x="340" y="164" text-anchor="middle" font-size="9" fill="#047857">Mesma tabela-verdade</text>

      <rect x="456" y="82" width="200" height="96" rx="10" fill="#FFFBEB" stroke="#FBBF24" stroke-width="1.5"/>
      <text x="556" y="102" text-anchor="middle" font-size="10.5" font-weight="700" fill="#92400E">EQUIVALÊNCIA 2 (OU)</text>
      <text x="556" y="126" text-anchor="middle" font-size="13" font-weight="800" fill="#D97706">~P ∨ Q</text>
      <text x="556" y="146" text-anchor="middle" font-size="9.5" font-weight="700" fill="#78350F">Regra do NEYMAR:</text>
      <text x="556" y="164" text-anchor="middle" font-size="9" fill="#92400E">NEga 1ª OU MAntém 2ª</text>
    `,
  },
  'conc-info-seguranca': {
    id: 'conc-info-seguranca',
    title: 'Esquema Visual · Tríade C-I-D-A & Fluxo da Assinatura Digital',
    caption: 'Assinatura Digital usa Chave Privada do emissor (garante Autenticidade + Integridade, NÃO sigilo!).',
    viewBox: '0 0 680 200',
    svgInner: `
      <rect x="8" y="8" width="290" height="184" rx="12" fill="#ECFEFF" stroke="#67E8F9" stroke-width="1.5"/>
      <text x="153" y="28" text-anchor="middle" font-size="11" font-weight="700" fill="#155E75">PILARES DA SEGURANÇA (C·I·D·A)</text>
      <text x="24" y="58" font-size="10" font-weight="700" fill="#0E7490">C · Confidencialidade</text><text x="156" y="58" font-size="9.5" fill="#334155">Sigilo (Criptografia)</text>
      <text x="24" y="88" font-size="10" font-weight="700" fill="#0E7490">I · Integridade</text><text x="156" y="88" font-size="9.5" fill="#334155">Sem alteração (Hash)</text>
      <text x="24" y="118" font-size="10" font-weight="700" fill="#0E7490">D · Disponibilidade</text><text x="156" y="118" font-size="9.5" fill="#334155">Acesso (Backup/Nobreak)</text>
      <text x="24" y="148" font-size="10" font-weight="700" fill="#0E7490">A · Autenticidade</text><text x="156" y="148" font-size="9.5" fill="#334155">Identidade (Assinatura)</text>
      <text x="24" y="176" font-size="9" font-weight="700" fill="#DC2626">Ransomware = Sequestro/Resgate de dados</text>

      <rect x="310" y="8" width="362" height="184" rx="12" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.5"/>
      <text x="491" y="28" text-anchor="middle" font-size="11" font-weight="700" fill="#0F172A">ASSINATURA DIGITAL (CRIPTO ASSIMÉTRICA)</text>
      <rect x="326" y="48" width="142" height="62" rx="8" fill="#EEF2FF" stroke="#6366F1"/>
      <text x="397" y="68" text-anchor="middle" font-size="10" font-weight="700" fill="#3730A3">Emissor (Alice)</text>
      <text x="397" y="86" text-anchor="middle" font-size="9" fill="#4338CA">Assina com sua</text>
      <text x="397" y="100" text-anchor="middle" font-size="9.5" font-weight="700" fill="#4F46E5">CHAVE PRIVADA</text>
      <path d="M472 79 L508 79" stroke="#4F46E5" stroke-width="2.5"/>
      <rect x="512" y="48" width="144" height="62" rx="8" fill="#ECFDF5" stroke="#10B981"/>
      <text x="584" y="68" text-anchor="middle" font-size="10" font-weight="700" fill="#065F46">Destinatário (Bob)</text>
      <text x="584" y="86" text-anchor="middle" font-size="9" fill="#047857">Valida com a</text>
      <text x="584" y="100" text-anchor="middle" font-size="9.5" font-weight="700" fill="#059669">CHAVE PÚBLICA Alice</text>
      <rect x="326" y="126" width="330" height="52" rx="8" fill="#FEF3C7" stroke="#F59E0B"/>
      <text x="491" y="146" text-anchor="middle" font-size="9.5" font-weight="700" fill="#92400E">Garante: Autenticidade + Integridade + Não Repúdio</text>
      <text x="491" y="165" text-anchor="middle" font-size="9.5" font-weight="700" fill="#DC2626">ATENÇÃO: Assinatura Digital NÃO garante sigilo!</text>
    `,
  },
  'conc-penal-crimes': {
    id: 'conc-penal-crimes',
    title: 'Esquema Visual · Crimes Funcionais (Código Penal) & Provimentos Lei 8.112',
    caption: 'Distinga rapidamente o núcleo do verbo cobrado pelas bancas: Exigir × Solicitar × Sentimento Pessoal.',
    viewBox: '0 0 680 200',
    svgInner: `
      <rect x="8" y="8" width="664" height="114" rx="12" fill="#FEF2F2" stroke="#FCA5A5" stroke-width="1.5"/>
      <text x="24" y="28" font-size="11" font-weight="700" fill="#991B1B">CRIMES CONTRA A ADMINISTRAÇÃO PÚBLICA (VERBOS-CHAVE)</text>
      <rect x="20" y="40" width="152" height="70" rx="8" fill="#FFFFFF" stroke="#EF4444"/>
      <text x="96" y="58" text-anchor="middle" font-size="10" font-weight="700" fill="#991B1B">Peculato (Art. 312)</text>
      <text x="96" y="76" text-anchor="middle" font-size="9" fill="#475569">Apropriar / Desviar bem</text>
      <text x="96" y="94" text-anchor="middle" font-size="8.5" font-weight="700" fill="#DC2626">Único c/ forma CULPOSA</text>

      <rect x="182" y="40" width="152" height="70" rx="8" fill="#FFFFFF" stroke="#F97316"/>
      <text x="258" y="58" text-anchor="middle" font-size="10" font-weight="700" fill="#9A3412">Concussão (Art. 316)</text>
      <text x="258" y="78" text-anchor="middle" font-size="11" font-weight="800" fill="#EA580C">EXIGIR</text>
      <text x="258" y="96" text-anchor="middle" font-size="8.5" fill="#7C2D12">Impõe vantagem indevida</text>

      <rect x="344" y="40" width="156" height="70" rx="8" fill="#FFFFFF" stroke="#D97706"/>
      <text x="422" y="58" text-anchor="middle" font-size="10" font-weight="700" fill="#92400E">Corrupção Pass. (317)</text>
      <text x="422" y="76" text-anchor="middle" font-size="9.5" font-weight="800" fill="#D97706">SOLICITAR / RECEBER</text>
      <text x="422" y="94" text-anchor="middle" font-size="8.5" fill="#78350F">ou Aceitar Promessa</text>

      <rect x="510" y="40" width="150" height="70" rx="8" fill="#FFFFFF" stroke="#7C3AED"/>
      <text x="585" y="58" text-anchor="middle" font-size="10" font-weight="700" fill="#5B21B6">Prevaricação (319)</text>
      <text x="585" y="76" text-anchor="middle" font-size="9" font-weight="700" fill="#6D28D9">Sentimento Pessoal</text>
      <text x="585" y="94" text-anchor="middle" font-size="8.5" fill="#4C1D95">Retardar/omitir ato</text>

      <rect x="8" y="132" width="664" height="60" rx="10" fill="#EEF2FF" stroke="#A5B4FC"/>
      <text x="24" y="154" font-size="10" font-weight="700" fill="#3730A3">LEI 8.112/90 · PROVIMENTOS:</text>
      <text x="24" y="176" font-size="9.5" fill="#1E1B4B">Originário: Nomeação · Derivados: Promoção · Readaptação (saúde) · Reversão (aposentado) · Reintegração (demitido ilegalmente) · Recondução</text>
    `,
  },
};

export function getDiagramSpec(diagramId: string): VisualDiagramSpec | null {
  return DIAGRAM_SPECS[diagramId] || null;
}

export function getDiagramSvgMarkup(diagramId: string): string {
  const spec = DIAGRAM_SPECS[diagramId];
  if (!spec) return '';
  const vb = spec.viewBox || '0 0 680 220';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="100%" style="max-width:760px;height:auto;font-family:system-ui,-apple-system,sans-serif;">${spec.svgInner}</svg>`;
}

export const StudyVisualDiagram: React.FC<{ diagramId: string }> = ({ diagramId }) => {
  const spec = DIAGRAM_SPECS[diagramId];
  if (!spec) return null;

  return (
    <figure className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <figcaption className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
          {spec.title}
        </figcaption>
      </div>
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={spec.viewBox || '0 0 680 220'}
          role="img"
          aria-label={spec.title}
          className="w-full h-auto min-w-[460px] select-none"
          dangerouslySetInnerHTML={{ __html: spec.svgInner }}
        />
      </div>
      <p className="text-[11px] text-slate-500 dark:text-slate-400">{spec.caption}</p>
    </figure>
  );
};
