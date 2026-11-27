/* eslint-disable -- VIVA: código do Precifica Viva trazido como está (app embutido); as telas serão reescritas em React. */
/* Precifica Viva — textos e montagem do contrato (PT e ES).
   Cada cláusula é um texto com variáveis {{nome}} e trechos condicionais [[flag|texto]] / [[!flag|texto]].
   Uma linha = um item numerado (1.1, 1.2…). Linhas vazias somem. */
(function () {
  'use strict';
  const C = window.Calc;
  const CT = (window.ContractDoc = {});

  // ---------- motor de modelo ----------
  CT.fill = function (tpl, v) {
    let s = String(tpl || ''), prev;
    do { prev = s; s = s.replace(/\[\[(!?)([a-z_]+)\|([^\[\]]*)\]\]/g, (m, neg, k, t) => (!!v[k] !== !!neg ? t : '')); } while (s !== prev);
    return s.replace(/\{\{([a-z_]+)\}\}/g, (m, k) => (v[k] == null || v[k] === '' ? '________' : String(v[k])));
  };
  CT.lines = (txt) => String(txt || '').split('\n').map((x) => x.replace(/\s+/g, ' ').replace(/\s+([.,;:])/g, '$1').trim()).filter((x) => x && !/^[.,;:]$/.test(x));

  // ---------- tipos de contrato ----------
  CT.TYPES = {
    project: { pt: 'Serviço único', es: 'Servicio único', d: 'Vídeo institucional, comercial, fotos. Escopo fechado, sinal e saldo, revisões.', title: { pt: 'Contrato de prestação de serviços de produção audiovisual', es: 'Contrato de prestación de servicios de producción audiovisual' } },
    event: { pt: 'Cobertura de evento / diária', es: 'Cobertura de evento', d: 'Data reservada, sinal não devolvido, hora extra, regra de chuva.', title: { pt: 'Contrato de prestação de serviços de cobertura audiovisual de evento', es: 'Contrato de prestación de servicios de cobertura audiovisual de evento' } },
    monthly: { pt: 'Plano pago por mês', es: 'Plan con pago mensual', d: 'Mensal ou semestral pago mês a mês. Duração mínima, renovação, aviso prévio, entregas do mês.', title: { pt: 'Contrato de prestação de serviços contínuos de produção de conteúdo audiovisual', es: 'Contrato de prestación de servicios continuos de producción de contenido audiovisual' } },
    upfront: { pt: 'Plano pago à vista', es: 'Plan pagado al contado', d: 'Semestral ou anual pago de uma vez. Prazo para usar as entregas, regra de cancelamento.', title: { pt: 'Contrato de prestação de serviços contínuos de produção de conteúdo audiovisual', es: 'Contrato de prestación de servicios continuos de producción de contenido audiovisual' } },
    installments: { pt: 'Plano parcelado', es: 'Plan en cuotas', d: 'Semestral ou anual dividido em parcelas que não dependem do ritmo das entregas.', title: { pt: 'Contrato de prestação de serviços contínuos de produção de conteúdo audiovisual', es: 'Contrato de prestación de servicios continuos de producción de contenido audiovisual' } },
    freela: { pt: 'Freela / subcontratação', es: 'Freelance / subcontratación', d: 'A Viva trabalha para outra produtora ou agência. Direitos ficam com quem contratou, sigilo, sem contato com o cliente final.', title: { pt: 'Contrato de prestação de serviços audiovisuais (subcontratação)', es: 'Contrato de prestación de servicios audiovisuales (subcontratación)' } },
  };
  CT.isRec = (t) => t === 'monthly' || t === 'upfront' || t === 'installments';

  // ---------- cláusulas padrão ----------
  // when: todas as flags precisam valer (prefixo ! = não)
  const K = (id, when, pt, es) => ({ id, when: when ? when.split(' ') : [], pt, es });
  CT.CLAUSES = [
    K('objeto', '', {
      t: 'Objeto',
      x: `A CONTRATADA prestará à CONTRATANTE serviços de produção audiovisual referentes a “{{objeto}}”[[plano|, no plano “{{plano}}”]], conforme o escopo descrito no Anexo I, que reproduz a Proposta {{proposta}} (versão {{versao}}) aprovada pelas partes.
O Anexo I faz parte deste contrato. Em caso de diferença entre os dois, vale o que está escrito neste contrato.
[[freela|A CONTRATADA atua como prestadora independente da CONTRATANTE[[cliente_final|, em projeto destinado a {{cliente_final}}]], seguindo o briefing e a direção criativa da CONTRATANTE.]]`,
    }, {
      t: 'Objeto',
      x: `LA CONTRATADA prestará a LA CONTRATANTE servicios de producción audiovisual referentes a “{{objeto}}”[[plano|, en el plan “{{plano}}”]], según el alcance descrito en el Anexo I, que reproduce la Propuesta {{proposta}} (versión {{versao}}) aprobada por las partes.
El Anexo I forma parte de este contrato. En caso de diferencia entre ambos, prevalece lo escrito en este contrato.
[[freela|LA CONTRATADA actúa como prestadora independiente de LA CONTRATANTE[[cliente_final|, en un proyecto destinado a {{cliente_final}}]], siguiendo el briefing y la dirección creativa de LA CONTRATANTE.]]`,
    }),
    K('escopo', '', {
      t: 'Escopo e o que não está incluído',
      x: `Está incluído somente o que consta no Anexo I. Pedidos fora dele serão orçados à parte e só serão feitos após aprovação por escrito, inclusive por e-mail ou WhatsApp.
[[nao_incluso|Não estão incluídos: {{nao_incluso}}.]]
[[!nao_incluso|Salvo menção expressa no Anexo I, não estão incluídos: atores ou modelos, locação de espaços, figurino, maquiagem, alimentação de terceiros, músicas de artistas conhecidos, mídia paga e impulsionamento.]]`,
    }, {
      t: 'Alcance y lo que no está incluido',
      x: `Está incluido solamente lo que consta en el Anexo I. Pedidos fuera de él se presupuestarán aparte y solo se realizarán tras aprobación por escrito, incluso por correo electrónico o WhatsApp.
[[nao_incluso|No están incluidos: {{nao_incluso}}.]]
[[!nao_incluso|Salvo mención expresa en el Anexo I, no están incluidos: actores o modelos, alquiler de espacios, vestuario, maquillaje, alimentación de terceros, música de artistas conocidos, pauta publicitaria e impulsos pagos.]]`,
    }),
    K('vigencia', 'recorrente', {
      t: 'Prazo e vigência',
      x: `[[duracao|Este contrato vale por {{duracao}}, de {{inicio}} a {{fim}}.]][[!duracao|Este contrato vale por prazo indeterminado, a partir de {{inicio}}.]]
[[renova|Ao final do prazo, ele se renova automaticamente por períodos iguais, salvo aviso de qualquer das partes com {{aviso_dias}} dias de antecedência.]]
[[termina|Ao final do prazo, o contrato termina. A continuidade depende de novo acordo por escrito.]]
[[reajuste|Na renovação, os valores podem ser reajustados pelo {{indice_reajuste}} acumulado dos últimos 12 meses, com aviso de {{aviso_dias}} dias.]]`,
    }, {
      t: 'Plazo y vigencia',
      x: `[[duracao|Este contrato rige por {{duracao}}, del {{inicio}} al {{fim}}.]][[!duracao|Este contrato rige por plazo indeterminado, a partir del {{inicio}}.]]
[[renova|Al final del plazo, se renueva automáticamente por períodos iguales, salvo aviso de cualquiera de las partes con {{aviso_dias}} días de anticipación.]]
[[termina|Al final del plazo, el contrato termina. La continuidad depende de un nuevo acuerdo por escrito.]]
[[reajuste|En la renovación, los valores podrán reajustarse según el {{indice_reajuste}} acumulado de los últimos 12 meses, con aviso de {{aviso_dias}} días.]]`,
    }),
    K('prazos', '!recorrente', {
      t: 'Prazos de execução e entrega',
      x: `[[evento|A cobertura será feita em {{data_evento}}[[horario_evento|, das {{horario_evento}}]][[local_evento|, em {{local_evento}}]]. Horas além do combinado serão cobradas a {{hora_extra}} por hora ou fração.]]
[[datas|A captação está prevista para {{datas}}.]]
A primeira versão do material será entregue em até {{dias_entrega}} dias úteis após [[evento|o evento]][[!evento|a captação e o recebimento de todo o material necessário]].
Os prazos ficam suspensos enquanto a CONTRATADA aguarda algo que depende da CONTRATANTE (aprovações, informações, acesso a locais, logotipos, textos ou pagamentos) e voltam a correr quando a pendência for resolvida.`,
    }, {
      t: 'Plazos de ejecución y entrega',
      x: `[[evento|La cobertura se realizará el {{data_evento}}[[horario_evento|, de {{horario_evento}}]][[local_evento|, en {{local_evento}}]]. Las horas adicionales a lo acordado se cobrarán a {{hora_extra}} por hora o fracción.]]
[[datas|La grabación está prevista para {{datas}}.]]
La primera versión del material se entregará en hasta {{dias_entrega}} días hábiles después [[evento|del evento]][[!evento|de la grabación y de la recepción de todo el material necesario]].
Los plazos quedan suspendidos mientras LA CONTRATADA espera algo que depende de LA CONTRATANTE (aprobaciones, informaciones, acceso a lugares, logotipos, textos o pagos) y vuelven a correr cuando la pendiente se resuelva.`,
    }),
    K('entregas', 'recorrente', {
      t: 'Entregas de cada período',
      x: `As entregas de cada período estão no Anexo I e seguem um calendário combinado no começo de cada mês.
Entregas não usadas no período por motivo da CONTRATANTE não passam para o período seguinte[[avista_ou_parc|, mas podem ser usadas até o fim da vigência]].
A CONTRATANTE deve mandar informações, aprovações e acessos com antecedência. Atrasos dela não geram reposição automática de entregas.`,
    }, {
      t: 'Entregas de cada período',
      x: `Las entregas de cada período están en el Anexo I y siguen un calendario acordado al inicio de cada mes.
Las entregas no utilizadas en el período por motivo de LA CONTRATANTE no pasan al período siguiente[[avista_ou_parc|, pero pueden utilizarse hasta el final de la vigencia]].
LA CONTRATANTE debe enviar informaciones, aprobaciones y accesos con anticipación. Sus demoras no generan reposición automática de entregas.`,
    }),
    K('revisoes', '', {
      t: 'Revisões e aprovação',
      x: `Estão incluídas {{revisoes}} rodada(s) de ajustes por peça, contadas a partir da primeira versão entregue. [[valor_revisao|Rodadas extras custam {{valor_revisao}} cada.]][[!valor_revisao|Rodadas extras serão orçadas à parte.]]
Ajustes são mudanças sobre o que já foi aprovado no roteiro ou briefing. Mudança de conceito, de roteiro ou nova captação é trabalho novo e será orçada à parte.
Se a CONTRATANTE não responder em até {{dias_aprovacao}} dias úteis depois de uma entrega, o material será considerado aprovado.`,
    }, {
      t: 'Revisiones y aprobación',
      x: `Están incluidas {{revisoes}} ronda(s) de ajustes por pieza, contadas a partir de la primera versión entregada. [[valor_revisao|Las rondas adicionales cuestan {{valor_revisao}} cada una.]][[!valor_revisao|Las rondas adicionales se presupuestarán aparte.]]
Los ajustes son cambios sobre lo ya aprobado en el guion o briefing. Cambios de concepto, de guion o una nueva grabación son trabajo nuevo y se presupuestarán aparte.
Si LA CONTRATANTE no responde en hasta {{dias_aprovacao}} días hábiles después de una entrega, el material se considerará aprobado.`,
    }),
    K('preco', '', {
      t: 'Preço e pagamento',
      x: `[[valor_fechado|Pelos serviços, a CONTRATANTE pagará o total de {{valor_total}} ({{valor_total_extenso}}), assim:]][[!valor_fechado|Pelos serviços, a CONTRATANTE pagará {{valor_periodo}} ({{valor_periodo_extenso}}) por mês, assim:]]
{{pagamento}}
Formas de pagamento aceitas: {{formas_pagamento}}.
Os valores não incluem as despesas da cláusula de despesas, quando houver.`,
    }, {
      t: 'Precio y pago',
      x: `[[valor_fechado|Por los servicios, LA CONTRATANTE pagará el total de {{valor_total}} ({{valor_total_extenso}}), de la siguiente forma:]][[!valor_fechado|Por los servicios, LA CONTRATANTE pagará {{valor_periodo}} ({{valor_periodo_extenso}}) por mes, de la siguiente forma:]]
{{pagamento}}
Formas de pago aceptadas: {{formas_pagamento}}.
Los valores no incluyen los gastos de la cláusula de gastos, cuando los haya.`,
    }),
    K('moeda', '', {
      t: 'Moeda',
      x: `Os valores estão em {{moeda}}. Pagamentos feitos em outra moeda serão convertidos pela cotação de venda do dia do pagamento, em casa de câmbio de Ciudad del Este, e eventuais tarifas bancárias ficam por conta de quem paga.
[[moeda_estr_br|A fixação em moeda estrangeira tem base no art. 13 da Lei 14.286/2021, porque uma das partes é residente no exterior.]]`,
    }, {
      t: 'Moneda',
      x: `Los valores están en {{moeda}}. Los pagos realizados en otra moneda se convertirán a la cotización de venta del día del pago, en casa de cambios de Ciudad del Este, y las eventuales tarifas bancarias corren por cuenta de quien paga.
[[moeda_estr_br|La fijación en moneda extranjera se basa en el art. 13 de la Ley brasileña 14.286/2021, porque una de las partes reside en el exterior.]]`,
    }),
    K('atraso', '', {
      t: 'Atraso no pagamento',
      x: `Valores pagos com atraso terão multa de {{multa_pct}}% e juros de {{juros_pct}}% ao mês, proporcionais aos dias de atraso[[br|, mais correção monetária pelo IPCA]].
Com atraso de mais de {{dias_suspensao}} dias, a CONTRATADA pode suspender os serviços e a entrega de arquivos até a regularização, sem que isso seja descumprimento dela.
[[parcelado|O atraso de qualquer parcela por mais de {{dias_suspensao}} dias faz vencer de uma vez as parcelas restantes.]]`,
    }, {
      t: 'Mora en el pago',
      x: `Los valores pagados con atraso tendrán una multa del {{multa_pct}}% e intereses del {{juros_pct}}% mensual, proporcionales a los días de atraso.
Con un atraso de más de {{dias_suspensao}} días, LA CONTRATADA podrá suspender los servicios y la entrega de archivos hasta la regularización, sin que esto constituya incumplimiento de su parte.
[[parcelado|El atraso de cualquier cuota por más de {{dias_suspensao}} días hace vencer de una sola vez las cuotas restantes.]]`,
    }),
    K('despesas', '', {
      t: 'Despesas',
      x: `Deslocamentos para fora de {{cidade_base}}, hospedagem, alimentação da equipe em diárias longas, aluguel de locações e taxas ou licenças de órgãos públicos não estão incluídos, salvo quando previstos no Anexo I, e serão pagos pela CONTRATANTE após aprovação prévia.`,
    }, {
      t: 'Gastos',
      x: `Traslados fuera de {{cidade_base}}, hospedaje, alimentación del equipo en jornadas largas, alquiler de locaciones y tasas o permisos de organismos públicos no están incluidos, salvo cuando estén previstos en el Anexo I, y serán pagados por LA CONTRATANTE previa aprobación.`,
    }),
    K('cancelamento', '!recorrente', {
      t: 'Cancelamento, remarcação e clima',
      x: `[[sinal|O sinal reserva a data e a equipe da CONTRATADA. Se a CONTRATANTE cancelar, ele não será devolvido[[consumidor|, salvo nos casos previstos no Código de Defesa do Consumidor]].]]
Cancelamentos com menos de {{dias_cancelamento}} dias da data marcada geram cobrança de {{taxa_cancelamento_pct}}% do valor total. Se o trabalho já tiver começado, também é devido o valor do que já foi feito.
A data pode ser remarcada uma vez, sem custo, com aviso de pelo menos {{dias_cancelamento}} dias, conforme a agenda da CONTRATADA. Novas remarcações podem gerar custos.
Chuva, falta de energia, problemas de acesso ao local ou outros fatos fora do controle das partes permitem remarcar a captação para a primeira data livre, de comum acordo, sem multa para nenhuma das partes.`,
    }, {
      t: 'Cancelación, reprogramación y clima',
      x: `[[sinal|La seña reserva la fecha y el equipo de LA CONTRATADA. Si LA CONTRATANTE cancela, no será devuelta.]]
Las cancelaciones con menos de {{dias_cancelamento}} días de la fecha fijada generan un cobro del {{taxa_cancelamento_pct}}% del valor total. Si el trabajo ya comenzó, también se debe el valor de lo ya realizado.
La fecha puede reprogramarse una vez, sin costo, con aviso de al menos {{dias_cancelamento}} días, según la agenda de LA CONTRATADA. Nuevas reprogramaciones pueden generar costos.
Lluvia, falta de energía, problemas de acceso al lugar u otros hechos fuera del control de las partes permiten reprogramar la grabación para la primera fecha libre, de común acuerdo, sin multa para ninguna de las partes.`,
    }),
    K('encerramento', 'recorrente', {
      t: 'Encerramento antes do prazo',
      x: `[[mensal|Qualquer das partes pode encerrar o contrato com aviso de {{aviso_dias}} dias.[[duracao| Se a CONTRATANTE encerrar antes do prazo mínimo, pagará multa de {{saida_pct}}% sobre as mensalidades que faltariam até o fim desse prazo.]]]]
[[avista|Se a CONTRATANTE encerrar antes do fim, [[devolve|será devolvido o valor proporcional às entregas não feitas, descontados {{saida_pct}}%]][[!devolve|não há devolução dos valores pagos, e as entregas restantes podem ser usadas até o fim da vigência]].]]
[[parcelado|Se a CONTRATANTE encerrar antes do fim, as parcelas já vencidas continuam devidas e, das que faltam, será cobrado {{saida_pct}}%.]]
Chuva, falta de energia e outros fatos fora do controle das partes permitem remarcar uma captação, sem multa, para a primeira data livre combinada.`,
    }, {
      t: 'Terminación antes del plazo',
      x: `[[mensal|Cualquiera de las partes puede terminar el contrato con aviso de {{aviso_dias}} días.[[duracao| Si LA CONTRATANTE lo termina antes del plazo mínimo, pagará una multa del {{saida_pct}}% sobre las mensualidades que faltarían hasta el final de ese plazo.]]]]
[[avista|Si LA CONTRATANTE termina antes del final, [[devolve|se devolverá el valor proporcional a las entregas no realizadas, descontado un {{saida_pct}}%]][[!devolve|no hay devolución de los valores pagados, y las entregas restantes pueden utilizarse hasta el final de la vigencia]].]]
[[parcelado|Si LA CONTRATANTE termina antes del final, las cuotas ya vencidas siguen siendo debidas y, de las que faltan, se cobrará el {{saida_pct}}%.]]
Lluvia, falta de energía y otros hechos fuera del control de las partes permiten reprogramar una grabación, sin multa, para la primera fecha libre acordada.`,
    }),
    K('rescisao', '', {
      t: 'Rescisão por descumprimento',
      x: `Qualquer das partes pode encerrar este contrato se a outra descumprir uma obrigação e não corrigir em até 10 dias depois de avisada por escrito.
Nesse caso, os serviços já feitos serão pagos de forma proporcional.`,
    }, {
      t: 'Rescisión por incumplimiento',
      x: `Cualquiera de las partes puede rescindir este contrato si la otra incumple una obligación y no la corrige dentro de los 10 días siguientes a ser notificada por escrito.
En ese caso, los servicios ya realizados se pagarán en forma proporcional.`,
    }),
    K('direitos', '', {
      t: 'Direitos autorais e de uso',
      x: `[[licenca|A CONTRATADA é autora e titular dos direitos patrimoniais sobre o material produzido e concede à CONTRATANTE licença de uso não exclusiva do material final para: {{midias}}; território: {{territorio}}; prazo: {{prazo_licenca}}.]]
[[cessao|A CONTRATADA cede à CONTRATANTE, de forma total e definitiva, os direitos patrimoniais sobre o material final entregue, para uso em: {{midias}}; território: {{territorio}}; prazo: {{prazo_licenca}}.]]
A [[licenca|licença]][[cessao|cessão]] só passa a valer depois do pagamento integral deste contrato.
Usos não previstos aqui, como novas mídias, campanhas pagas não incluídas ou repasse do material a terceiros, dependem de autorização por escrito e podem ser cobrados.
Os direitos morais de autor, como o de ser reconhecido como autor, continuam com a CONTRATADA e seus profissionais, conforme {{lei_autor}}.`,
    }, {
      t: 'Derechos de autor y de uso',
      x: `[[licenca|LA CONTRATADA es autora y titular de los derechos patrimoniales sobre el material producido y otorga a LA CONTRATANTE una licencia de uso no exclusiva del material final para: {{midias}}; territorio: {{territorio}}; plazo: {{prazo_licenca}}.]]
[[cessao|LA CONTRATADA cede a LA CONTRATANTE, de forma total y definitiva, los derechos patrimoniales sobre el material final entregado, para uso en: {{midias}}; territorio: {{territorio}}; plazo: {{prazo_licenca}}.]]
La [[licenca|licencia]][[cessao|cesión]] solo tiene efecto después del pago íntegro de este contrato.
Los usos no previstos aquí, como nuevos medios, campañas pagas no incluidas o la transferencia del material a terceros, requieren autorización por escrito y pueden cobrarse.
Los derechos morales de autor, como el de ser reconocido como autor, permanecen con LA CONTRATADA y sus profesionales, conforme {{lei_autor}}.`,
    }),
    K('bruto', '', {
      t: 'Material bruto e arquivos',
      x: `[[bruto_nao|O material bruto (arquivos de câmera, projetos de edição e tomadas não usadas) pertence à CONTRATADA e não é entregue.]]
[[bruto_pago|O material bruto pode ser entregue mediante pagamento adicional, a ser orçado.]]
[[bruto_incluso|O material bruto será entregue em disco ou link fornecido pela CONTRATANTE, em até {{dias_entrega}} dias após o fim dos trabalhos.]]
Os arquivos finais são entregues por link de download. A CONTRATADA guarda uma cópia de segurança por {{dias_guarda}} dias após a entrega. Depois disso, não responde pela guarda.`,
    }, {
      t: 'Material bruto y archivos',
      x: `[[bruto_nao|El material bruto (archivos de cámara, proyectos de edición y tomas no utilizadas) pertenece a LA CONTRATADA y no se entrega.]]
[[bruto_pago|El material bruto puede entregarse mediante un pago adicional, a presupuestar.]]
[[bruto_incluso|El material bruto se entregará en un disco o enlace proporcionado por LA CONTRATANTE, en hasta {{dias_entrega}} días después del fin de los trabajos.]]
Los archivos finales se entregan por enlace de descarga. LA CONTRATADA guarda una copia de seguridad por {{dias_guarda}} días después de la entrega. Pasado ese plazo, no responde por su resguardo.`,
    }),
    K('divulgacao', '', {
      t: 'Divulgação e crédito',
      x: `[[portfolio|A CONTRATADA pode mostrar o material final no seu portfólio, site e redes sociais depois que a CONTRATANTE o publicar ou 60 dias após a entrega, o que ocorrer primeiro.]]
[[!portfolio|A CONTRATADA não usará o material no seu portfólio sem autorização por escrito da CONTRATANTE.]]
[[credito|Quando o formato permitir, a CONTRATANTE dará crédito à CONTRATADA na publicação (por exemplo: “Produção: {{contratada_nome}}”).]]`,
    }, {
      t: 'Difusión y crédito',
      x: `[[portfolio|LA CONTRATADA puede mostrar el material final en su portafolio, sitio web y redes sociales después de que LA CONTRATANTE lo publique o 60 días después de la entrega, lo que ocurra primero.]]
[[!portfolio|LA CONTRATADA no utilizará el material en su portafolio sin autorización por escrito de LA CONTRATANTE.]]
[[credito|Cuando el formato lo permita, LA CONTRATANTE dará crédito a LA CONTRATADA en la publicación (por ejemplo: “Producción: {{contratada_nome}}”).]]`,
    }),
    K('imagem', 'pessoas', {
      t: 'Imagem de pessoas, marcas e locais',
      x: `[[autoriza_cliente|A CONTRATANTE obtém as autorizações de uso de imagem e voz das pessoas que aparecem no material (funcionários, clientes, convidados) e de uso dos locais de gravação, e responde pela falta delas.]]
[[autoriza_viva|A CONTRATADA obtém, por escrito, as autorizações de uso de imagem e voz das pessoas que contratar ou dirigir para a gravação.]]
[[menores|Menores de idade só participam com autorização escrita dos pais ou responsáveis, entregue antes da gravação[[br|, conforme o Estatuto da Criança e do Adolescente]].]]
A CONTRATANTE garante que pode usar as marcas, logotipos, textos e materiais que fornecer, e responde por reclamações de terceiros sobre eles.`,
    }, {
      t: 'Imagen de personas, marcas y lugares',
      x: `[[autoriza_cliente|LA CONTRATANTE obtiene las autorizaciones de uso de imagen y voz de las personas que aparecen en el material (funcionarios, clientes, invitados) y de uso de los lugares de grabación, y responde por su falta.]]
[[autoriza_viva|LA CONTRATADA obtiene, por escrito, las autorizaciones de uso de imagen y voz de las personas que contrate o dirija para la grabación.]]
[[menores|Los menores de edad solo participan con autorización escrita de sus padres o responsables, entregada antes de la grabación.]]
LA CONTRATANTE garantiza que puede utilizar las marcas, logotipos, textos y materiales que proporcione, y responde por reclamos de terceros sobre ellos.`,
    }),
    K('musica', '', {
      t: 'Músicas e imagens de terceiros',
      x: `[[musica_viva|As músicas e imagens de banco usadas são licenciadas pela CONTRATADA para os usos previstos neste contrato. Usos além deles podem exigir nova licença.]]
[[musica_cliente|Músicas ou materiais fornecidos pela CONTRATANTE são de responsabilidade dela, inclusive quanto aos direitos de uso.]]
Músicas de artistas conhecidos só serão usadas com licença do titular, cujo custo é da CONTRATANTE.`,
    }, {
      t: 'Música e imágenes de terceros',
      x: `[[musica_viva|La música y las imágenes de banco utilizadas son licenciadas por LA CONTRATADA para los usos previstos en este contrato. Usos más allá de ellos pueden requerir una nueva licencia.]]
[[musica_cliente|La música o materiales proporcionados por LA CONTRATANTE son de su responsabilidad, incluso en cuanto a los derechos de uso.]]
La música de artistas conocidos solo se utilizará con licencia del titular, cuyo costo corre por cuenta de LA CONTRATANTE.`,
    }),
    K('drone', 'drone', {
      t: 'Imagens aéreas (drone)',
      x: `[[br|Os voos com drone seguem as regras da ANAC e do DECEA, com o equipamento cadastrado no SISANT, autorização de voo e seguro obrigatório (RETA).]]
[[py|Os voos com drone seguem as normas da DINAC (Regulamento R 1103), inclusive sobre permissões, áreas restritas e voos somente de dia.]]
O piloto pode cancelar ou adiar um voo por chuva, vento, área restrita ou risco à segurança, sem que isso seja descumprimento. O voo será remarcado quando possível.`,
    }, {
      t: 'Imágenes aéreas (dron)',
      x: `[[br|Los vuelos con dron siguen las reglas de la ANAC y del DECEA de Brasil, con el equipo registrado en el SISANT, autorización de vuelo y seguro obligatorio (RETA).]]
[[py|Los vuelos con dron siguen las normas de la DINAC (Reglamento R 1103), incluso sobre permisos, áreas restringidas y vuelos solo diurnos.]]
El piloto puede cancelar o postergar un vuelo por lluvia, viento, área restringida o riesgo para la seguridad, sin que esto constituya incumplimiento. El vuelo se reprogramará cuando sea posible.`,
    }),
    K('sigilo', '', {
      t: 'Confidencialidade',
      x: `As partes manterão em sigilo as informações comerciais e estratégicas e os materiais ainda não publicados a que tiverem acesso, durante o contrato e por 2 anos após o seu fim.
[[freela|A CONTRATADA não divulgará o projeto e não fará contato comercial direto com o cliente final da CONTRATANTE para oferecer os mesmos serviços durante o contrato e por 12 meses após o seu fim, salvo autorização por escrito.]]`,
    }, {
      t: 'Confidencialidad',
      x: `Las partes mantendrán en reserva las informaciones comerciales y estratégicas y los materiales aún no publicados a los que tengan acceso, durante el contrato y por 2 años después de su finalización.
[[freela|LA CONTRATADA no divulgará el proyecto ni hará contacto comercial directo con el cliente final de LA CONTRATANTE para ofrecer los mismos servicios durante el contrato y por 12 meses después de su finalización, salvo autorización por escrito.]]`,
    }),
    K('dados', '', {
      t: 'Dados pessoais',
      x: `As partes usarão os dados pessoais a que tiverem acesso (como nomes, imagens e contatos) apenas para cumprir este contrato, com cuidados razoáveis de segurança, conforme {{lei_dados}}.`,
    }, {
      t: 'Datos personales',
      x: `Las partes utilizarán los datos personales a los que tengan acceso (como nombres, imágenes y contactos) solo para cumplir este contrato, con cuidados razonables de seguridad, conforme {{lei_dados}}.`,
    }),
    K('responsabilidade', '', {
      t: 'Responsabilidade',
      x: `A CONTRATADA faz cópias de segurança durante a produção. Se o material se perder por falha técnica, a responsabilidade dela se limita a refazer a captação, quando possível, ou a devolver o valor pago pela parte perdida.
A responsabilidade total de cada parte neste contrato fica limitada ao valor total do contrato, salvo em caso de dolo.
A CONTRATADA responde pela entrega do que foi contratado, não pelos resultados comerciais do material (vendas, alcance ou seguidores).`,
    }, {
      t: 'Responsabilidad',
      x: `LA CONTRATADA realiza copias de seguridad durante la producción. Si el material se pierde por una falla técnica, su responsabilidad se limita a repetir la grabación, cuando sea posible, o a devolver el valor pagado por la parte perdida.
La responsabilidad total de cada parte en este contrato queda limitada al valor total del contrato, salvo en caso de dolo.
LA CONTRATADA responde por la entrega de lo contratado, no por los resultados comerciales del material (ventas, alcance o seguidores).`,
    }),
    K('geral', '', {
      t: 'Disposições gerais',
      x: `As partes são independentes. Este contrato não cria vínculo de emprego, sociedade ou representação entre elas.
Avisos e aprovações podem ser feitos por e-mail ou WhatsApp, pelos contatos indicados no início deste contrato.
[[eletronica|Este contrato pode ser assinado eletronicamente, e as partes reconhecem a validade dessa assinatura, conforme {{lei_assinatura}}.]]
Tolerar um descumprimento não significa abrir mão do direito de exigir o cumprimento depois.`,
    }, {
      t: 'Disposiciones generales',
      x: `Las partes son independientes. Este contrato no crea relación laboral, sociedad ni representación entre ellas.
Los avisos y aprobaciones pueden hacerse por correo electrónico o WhatsApp, a los contactos indicados al inicio de este contrato.
[[eletronica|Este contrato puede firmarse electrónicamente, y las partes reconocen la validez de esa firma, conforme {{lei_assinatura}}.]]
Tolerar un incumplimiento no significa renunciar al derecho de exigir el cumplimiento después.`,
    }),
    K('foro', '', {
      t: 'Lei aplicável e foro',
      x: `Este contrato segue as leis {{lei_pais}}.
Fica eleito o foro de {{foro}} para resolver qualquer questão sobre este contrato[[!consumidor|, com renúncia a qualquer outro]].`,
    }, {
      t: 'Ley aplicable y jurisdicción',
      x: `Este contrato se rige por las leyes {{lei_pais}}.
Las partes se someten a la jurisdicción de los tribunales de {{foro}} para resolver cualquier cuestión sobre este contrato[[!consumidor|, con renuncia a cualquier otra]].`,
    }),
  ];
  CT.byId = (id) => CT.CLAUSES.find((c) => c.id === id);

  // variáveis que aparecem na ajuda do editor de cláusulas
  CT.VARS = {
    contratante: 'nome legal do cliente', contratada_nome: 'nome da Viva', objeto: 'título do orçamento', plano: 'pacote escolhido', proposta: 'número do orçamento', versao: 'versão aprovada',
    valor_total: 'valor total', valor_total_extenso: 'valor total por extenso', valor_periodo: 'valor por mês/período', pagamento: 'linhas do pagamento (geradas)', formas_pagamento: 'formas de pagamento', moeda: 'moeda do contrato',
    inicio: 'data de início', fim: 'data de fim', duracao: 'duração', aviso_dias: 'aviso prévio (dias)', saida_pct: 'multa por sair antes (%)', revisoes: 'rodadas de revisão', valor_revisao: 'preço da rodada extra',
    dias_aprovacao: 'dias para aprovar', dias_entrega: 'dias para entregar', multa_pct: 'multa por atraso (%)', juros_pct: 'juros ao mês (%)', dias_suspensao: 'dias até suspender', dias_cancelamento: 'aviso para cancelar (dias)',
    taxa_cancelamento_pct: 'taxa de cancelamento (%)', data_evento: 'data do evento', horario_evento: 'horário', local_evento: 'local', hora_extra: 'preço da hora extra', datas: 'datas de captação',
    midias: 'onde pode usar', territorio: 'território', prazo_licenca: 'prazo de uso', dias_guarda: 'dias de backup', foro: 'cidade do foro', cidade_base: 'cidade-base', cliente_final: 'cliente final (freela)',
    lei_autor: 'lei de direito autoral', lei_dados: 'lei de dados', lei_assinatura: 'lei da assinatura eletrônica', lei_pais: 'leis de qual país', indice_reajuste: 'índice de reajuste', nao_incluso: 'o que não está incluído',
  };
  CT.FLAGS = 'br py pj pf consumidor projeto evento mensal avista parcelado avista_ou_parc freela recorrente duracao renova termina reajuste sinal licenca cessao bruto_nao bruto_pago bruto_incluso portfolio credito pessoas menores autoriza_cliente autoriza_viva musica_viva musica_cliente drone eletronica moeda_estr_br valor_fechado devolve plano'.split(' ');

  // ---------- números por extenso ----------
  const PT = {
    u: ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'],
    t: ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'],
    h: ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'],
  };
  function pt999(n) {
    if (n === 100) return 'cem';
    const c = Math.floor(n / 100), r = n % 100, out = [];
    if (c) out.push(PT.h[c]);
    if (r) out.push(r < 20 ? PT.u[r] : PT.t[Math.floor(r / 10)] + (r % 10 ? ' e ' + PT.u[r % 10] : ''));
    return out.join(' e ');
  }
  function ptInt(n) {
    if (n === 0) return 'zero';
    const g = []; let x = n; while (x > 0) { g.push(x % 1000); x = Math.floor(x / 1000); }
    const names = [null, ['mil', 'mil'], ['milhão', 'milhões'], ['bilhão', 'bilhões']];
    const parts = [];
    for (let i = g.length - 1; i >= 0; i--) {
      const v = g[i]; if (!v) continue;
      let w = i === 1 && v === 1 ? 'mil' : pt999(v) + (i ? ' ' + names[i][v === 1 ? 0 : 1] : '');
      parts.push({ w, v, i });
    }
    return parts.map((p, k) => { if (k === 0) return p.w; const last = k === parts.length - 1; return (last && (p.v < 100 || p.v % 100 === 0) ? ' e ' : ' ') + p.w; }).join('');
  }
  const ES = {
    u: ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'],
    t: ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'],
    h: ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'],
  };
  function es999(n, apoc) {
    if (n === 100) return 'cien';
    const c = Math.floor(n / 100), r = n % 100, out = [];
    if (c) out.push(ES.h[c]);
    if (r) {
      let w = r < 30 ? ES.u[r] : ES.t[Math.floor(r / 10)] + (r % 10 ? ' y ' + ES.u[r % 10] : '');
      if (apoc) w = w.replace(/uno$/, 'ún').replace(/^ún$/, 'un').replace(/veintiún$/, 'veintiún');
      out.push(w);
    }
    return out.join(' ');
  }
  function esInt(n, apocEnd) {
    if (n === 0) return 'cero';
    const g = []; let x = n; while (x > 0) { g.push(x % 1000); x = Math.floor(x / 1000); }
    const parts = [];
    for (let i = g.length - 1; i >= 0; i--) {
      const v = g[i]; if (!v) continue;
      if (i === 0) parts.push(es999(v, apocEnd));
      else if (i === 1) parts.push(v === 1 ? 'mil' : es999(v, true) + ' mil');
      else if (i === 2) parts.push(v === 1 ? 'un millón' : es999(v, true) + ' millones');
      else parts.push(v === 1 ? 'mil millones' : es999(v, true) + ' mil millones');
    }
    return parts.join(' ');
  }
  const CURW = {
    pt: { BRL: ['real', 'reais', 'centavo', 'centavos'], PYG: ['guarani', 'guaranis'], USD: ['dólar americano', 'dólares americanos', 'centavo', 'centavos'] },
    es: { BRL: ['real', 'reales', 'centavo', 'centavos'], PYG: ['guaraní', 'guaraníes'], USD: ['dólar estadounidense', 'dólares estadounidenses', 'centavo', 'centavos'] },
  };
  CT.words = function (v, cur, lang) {
    lang = lang === 'es' ? 'es' : 'pt';
    const w = CURW[lang][cur] || CURW[lang].BRL;
    v = Math.round(Math.abs(Number(v) || 0) * 100) / 100;
    if (!Number.isFinite(v) || v > 1e15) return '';
    let n = Math.floor(v), c = Math.round((v - n) * 100);
    if (cur === 'PYG') { n = Math.round(v); c = 0; }
    const int = lang === 'es' ? esInt(n, true) : ptInt(n);
    const de = n >= 1e6 && n % 1e6 === 0 ? ' de ' : ' ';
    let s = n ? int + de + (n === 1 ? w[0] : w[1]) : '';
    if (c && w[2]) s += (s ? ' ' + (lang === 'es' ? 'con' : 'e') + ' ' : '') + (lang === 'es' ? esInt(c, true) : ptInt(c)) + ' ' + (c === 1 ? w[2] : w[3]);
    return s || (lang === 'es' ? 'cero' : 'zero') + ' ' + w[1];
  };

  // ---------- datas ----------
  const MON = { pt: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'], es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'] };
  CT.dateLong = function (iso, lang) {
    if (!iso) return '';
    const d = new Date(String(iso).slice(0, 10) + 'T12:00:00');
    if (isNaN(d)) return '';
    return `${d.getDate()} de ${MON[lang === 'es' ? 'es' : 'pt'][d.getMonth()]} de ${d.getFullYear()}`;
  };
  CT.addMonths = function (iso, m) {
    const d = new Date(String(iso).slice(0, 10) + 'T12:00:00');
    if (isNaN(d)) return '';
    const day = d.getDate();
    d.setMonth(d.getMonth() + m);
    if (d.getDate() < day) d.setDate(0);
    d.setDate(d.getDate() - 1);
    return C.isoDay(d);
  };

  // ---------- documentos ----------
  CT.DOCS = { cnpj: 'CNPJ', cpf: 'CPF', ruc: 'RUC', ci: { pt: 'CI', es: 'C.I.' }, passport: { pt: 'Passaporte', es: 'Pasaporte' }, other: { pt: 'Documento', es: 'Documento' } };
  CT.docLabel = (t, lang) => { const x = CT.DOCS[t] || CT.DOCS.other; return typeof x === 'string' ? x : x[lang === 'es' ? 'es' : 'pt']; };

  const MEDIA = {
    social: { pt: 'redes sociais', es: 'redes sociales' }, site: { pt: 'site e e-mail', es: 'sitio web y correo' }, ads: { pt: 'anúncios pagos na internet', es: 'anuncios pagos en internet' },
    tv: { pt: 'TV e cinema', es: 'TV y cine' }, print: { pt: 'material impresso', es: 'material impreso' }, events: { pt: 'eventos, telas e pontos de venda', es: 'eventos, pantallas y puntos de venta' }, internal: { pt: 'uso interno (treinamento e apresentações)', es: 'uso interno (capacitación y presentaciones)' },
  };
  CT.MEDIA = MEDIA;
  const TERR = { country: { pt: 'o país da CONTRATANTE', es: 'el país de LA CONTRATANTE' }, mercosul: { pt: 'países do Mercosul', es: 'países del Mercosur' }, world: { pt: 'mundial', es: 'mundial' } };
  const TERM = { 1: { pt: '1 ano', es: '1 año' }, 2: { pt: '2 anos', es: '2 años' }, 5: { pt: '5 anos', es: '5 años' }, 0: { pt: 'sem limite de tempo', es: 'sin límite de tiempo' } };
  const LAW = {
    BR: { pais: { pt: 'da República Federativa do Brasil', es: 'de la República Federativa del Brasil' }, autor: { pt: 'a Lei 9.610/1998', es: 'la Ley brasileña 9.610/1998' }, dados: { pt: 'a Lei Geral de Proteção de Dados (Lei 13.709/2018)', es: 'la Ley General de Protección de Datos de Brasil (Ley 13.709/2018)' }, assin: { pt: 'a Lei 14.063/2020 e a MP 2.200-2/2001', es: 'la Ley brasileña 14.063/2020 y la MP 2.200-2/2001' }, indice: { pt: 'IPCA', es: 'IPCA' } },
    PY: { pais: { pt: 'da República do Paraguai', es: 'de la República del Paraguay' }, autor: { pt: 'a Lei paraguaia 1.328/1998', es: 'la Ley 1.328/1998' }, dados: { pt: 'a lei paraguaia de proteção de dados pessoais (Lei 7.593/2025)', es: 'la Ley 7.593/2025 de protección de datos personales' }, assin: { pt: 'a Lei paraguaia 6.822/2021', es: 'la Ley 6.822/2021 de servicios de confianza' }, indice: { pt: 'IPC do Banco Central do Paraguai', es: 'IPC del Banco Central del Paraguay' } },
  };

  // ---------- valores do contrato ----------
  // devolve números (na moeda base da proposta) e o tipo
  CT.money = function (k, p) {
    const out = { once: 0, per: 0, total: 0, extrasOnce: 0, extrasRec: 0, pi: null, pk: null, extras: [] };
    const ex = (p.extras || []).filter((x) => (k.extras || []).includes(x.id));
    out.extras = ex;
    if (p.kind === 'packages') {
      const pk = (p.packages || []).find((x) => x.id === k.packageId) || p.packages.find((x) => x.id === p.chosenPackageId) || p.packages[0];
      if (!pk) return out;
      const pi = C.planInfo(pk);
      out.pk = pk; out.pi = pi;
      ex.forEach((x) => { if ((x.period || 'once') === 'once' || !pi.recurring) out.extrasOnce += C.n0(x.price); else if (x.period === pk.period) out.extrasRec += C.n0(x.price); else out.extrasOnce += C.n0(x.price); });
      out.per = pi.price + out.extrasRec;
      out.total = (pi.recurring ? (pi.term ? out.per * pi.term : out.per) : out.per) + out.extrasOnce;
      out.fixed = !pi.recurring || !!pi.term;
    } else {
      const t = C.projectTotals(p);
      ex.forEach((x) => { out.extrasOnce += C.n0(x.price); });
      out.total = t.total + out.extrasOnce;
      out.per = out.total;
      out.fixed = true;
      out.tt = t;
    }
    return out;
  };

  // ---------- variáveis ----------
  CT.vars = function (ctx) {
    const { k, data } = ctx;
    const p = ctx.p;
    const lang = k.lang === 'es' ? 'es' : 'pt';
    const co = data.company || {};
    const cfg = k.cond || {};
    const fx = ctx.fx;
    const cur = k.cur || p.base || 'BRL';
    const conv = (v) => C.conv(v, p.base || 'BRL', cur, fx);
    const M = (v) => C.fmtMoney(conv(v), cur, { cents: true });
    const W = (v) => CT.words(conv(v), cur, lang);
    const m = CT.money(k, p);
    const t = k.type || 'project';
    const rec = CT.isRec(t);
    const pi = m.pi;
    const br = k.country === 'BR', py = !br;
    const cl = k.client || {};
    const L = (a, b) => (lang === 'es' ? b : a);
    const law = LAW[br ? 'BR' : 'PY'];
    const pct = (v) => C.fmtNum(C.n0(v), C.n0(v) % 1 ? 1 : 0);
    const v = {};
    v.br = br; v.py = py; v.pj = cl.kind !== 'pf'; v.pf = cl.kind === 'pf';
    v.consumidor = !!cl.consumer;
    v.projeto = t === 'project'; v.evento = t === 'event'; v.freela = t === 'freela';
    v.mensal = t === 'monthly'; v.avista = t === 'upfront'; v.parcelado = t === 'installments'; v.avista_ou_parc = v.avista || v.parcelado;
    v.recorrente = rec;
    const months = rec ? (C.n0(cfg.months) || (pi ? pi.months : 0)) : 0;
    v.duracao = months ? `${months} ${months === 1 ? L('mês', 'mes') : 'meses'}` : '';
    v.inicio = CT.dateLong(cfg.start, lang);
    v.fim = months && cfg.start ? CT.dateLong(CT.addMonths(cfg.start, months), lang) : '';
    v.renova = rec && !!months && cfg.renew !== 'end';
    v.termina = rec && !!months && cfg.renew === 'end';
    v.reajuste = rec && !!cfg.readjust;
    v.indice_reajuste = law.indice[lang];
    v.aviso_dias = C.n0(cfg.noticeDays) || 30;
    v.saida_pct = pct(cfg.exitPct);
    v.devolve = cfg.refund === 'prop';
    v.sinal = (t === 'project' || t === 'event') && C.n0(cfg.depositPct) > 0;
    v.revisoes = C.n0(cfg.revisions);
    v.valor_revisao = C.n0(cfg.revisionPrice) ? C.fmtMoney(C.n0(cfg.revisionPrice), cur, { cents: true }) : '';
    v.dias_aprovacao = C.n0(cfg.approvalDays) || 5;
    v.dias_entrega = C.n0(cfg.deliveryDays) || 15;
    v.multa_pct = pct(cfg.finePct); v.juros_pct = pct(cfg.interestPct);
    v.dias_suspensao = C.n0(cfg.suspendDays) || 15;
    v.dias_cancelamento = C.n0(cfg.cancelDays) || 7;
    v.taxa_cancelamento_pct = pct(cfg.cancelFeePct);
    v.data_evento = CT.dateLong(cfg.eventDate, lang);
    v.horario_evento = cfg.eventHours || '';
    v.local_evento = cfg.eventPlace || '';
    v.hora_extra = C.n0(cfg.overtime) ? C.fmtMoney(C.n0(cfg.overtime), cur, { cents: true }) : '';
    v.datas = cfg.shootDates || '';
    v.cidade_base = co.city || 'Ciudad del Este';
    v.cliente_final = t === 'freela' ? cfg.endClient || '' : '';
    // direitos
    const rights = t === 'freela' ? 'cessao' : cfg.rights || 'license';
    v.licenca = rights === 'license'; v.cessao = rights === 'cessao';
    const media = (cfg.media && cfg.media.length ? cfg.media : ['social', 'site', 'ads']).map((x) => (MEDIA[x] || {})[lang]).filter(Boolean);
    v.midias = media.length > 1 ? media.slice(0, -1).join(', ') + L(' e ', ' y ') + media[media.length - 1] : media[0] || '';
    v.territorio = (TERR[cfg.territory || 'country'] || TERR.country)[lang];
    v.prazo_licenca = (TERM[String(cfg.licenseYears == null ? 0 : cfg.licenseYears)] || TERM[0])[lang];
    v.bruto_nao = (cfg.raw || 'no') === 'no'; v.bruto_pago = cfg.raw === 'paid'; v.bruto_incluso = cfg.raw === 'included';
    v.dias_guarda = C.n0(cfg.retentionDays) || 90;
    v.portfolio = t === 'freela' ? !!cfg.portfolioFreela : cfg.portfolio !== false;
    v.credito = t !== 'freela' && cfg.credit !== false;
    v.pessoas = cfg.people !== 'none';
    v.autoriza_cliente = v.pessoas && (cfg.authBy || 'client') === 'client';
    v.autoriza_viva = v.pessoas && (cfg.authBy === 'viva' || cfg.people === 'cast');
    v.menores = v.pessoas && !!cfg.minors;
    v.musica_viva = (cfg.music || 'viva') === 'viva'; v.musica_cliente = cfg.music === 'client';
    v.drone = !!cfg.drone;
    v.eletronica = (k.sign || 'electronic') === 'electronic';
    v.moeda_estr_br = br && cur !== 'BRL';
    // leis
    v.lei_pais = law.pais[lang]; v.lei_autor = law.autor[lang]; v.lei_dados = law.dados[lang]; v.lei_assinatura = law.assin[lang];
    v.foro = br ? cfg.forumBR || 'Foz do Iguaçu/PR' : cfg.forumPY || 'Ciudad del Este';
    if (v.consumidor && br && cl.city) v.foro = cl.city;
    // partes
    v.contratante = cl.legalName || '';
    v.contratada_nome = co.legalName || co.name || '';
    v.objeto = PDFfill(p.title || (p.kind === 'packages' ? L('produção de conteúdo audiovisual', 'producción de contenido audiovisual') : L('produção audiovisual', 'producción audiovisual')), ctx);
    v.plano = m.pk ? m.pk.name || '' : '';
    v.proposta = p.number || '';
    v.versao = k.proposalVer || p.ver || 1;
    v.moeda = ({ BRL: L('reais (R$)', 'reales (R$)'), PYG: L('guaranis (₲)', 'guaraníes (₲)'), USD: L('dólares americanos (US$)', 'dólares estadounidenses (US$)') })[cur];
    const nao = String(p.notIncluded || '').split('\n').map((x) => x.replace(/^[-•·\s]+/, '').replace(/[.;]\s*$/, '').trim()).filter(Boolean);
    v.nao_incluso = nao.length ? PDFfill(nao.join('; '), ctx) : '';
    // valores
    v.valor_fechado = !!m.fixed;
    v.valor_total = M(m.total); v.valor_total_extenso = W(m.total);
    v.valor_periodo = M(m.per); v.valor_periodo_extenso = W(m.per);
    v.formas_pagamento = (ctx.payMethods || []).map((x) => x.name).filter(Boolean).join(', ') || L('transferência bancária ou Pix', 'transferencia bancaria');
    v.pagamento = CT.schedule(k, p, m, { M, lang, t, pi, cfg, months }).join('\n');
    return v;
  };
  function PDFfill(s, ctx) { return window.ProposalPdf ? window.ProposalPdf.fillText(s, window.ProposalPdf.tagNames(ctx.p, ctx.data)) : s; }

  CT.schedule = function (k, p, m, o) {
    const { M, lang, t, pi, cfg } = o;
    const L = (a, b) => (lang === 'es' ? b : a);
    const out = [];
    const pct = (v) => C.fmtNum(v, v % 1 ? 1 : 0);
    const day = C.n0(cfg.payDay) || 10;
    const pkSched = pi && (pi.pay === 'split' || pi.pay === 'custom');
    if ((t === 'project' || t === 'event' || t === 'freela') && !pkSched) {
      const parts = (p.payParts || []).filter((x) => C.n0(x.pct) > 0);
      const sum = parts.reduce((a, x) => a + C.n0(x.pct), 0);
      if (t === 'freela' && cfg.freelaPay !== 'parts') {
        out.push(L(`${M(m.total)} em até ${C.n0(cfg.payDays) || 15} dias após a entrega final do material.`, `${M(m.total)} en hasta ${C.n0(cfg.payDays) || 15} días después de la entrega final del material.`));
      } else if (cfg.useParts && parts.length && Math.abs(sum - 100) < 0.01) {
        parts.forEach((x) => out.push(`${pct(C.n0(x.pct))}% (${M(m.total * C.n0(x.pct) / 100)}) ${PDFfill(x.label || '', { p, data: window.App.S.data })}.`.replace(/\s+\./, '.')));
      } else {
        const dep = Math.max(0, Math.min(100, C.n0(cfg.depositPct)));
        if (dep >= 100) out.push(L(`Pagamento integral de ${M(m.total)} na assinatura deste contrato.`, `Pago total de ${M(m.total)} a la firma de este contrato.`));
        else if (dep > 0) {
          out.push(L(`Sinal de ${pct(dep)}% (${M(m.total * dep / 100)}) na assinatura deste contrato, que reserva a data e a equipe.`, `Seña del ${pct(dep)}% (${M(m.total * dep / 100)}) a la firma de este contrato, que reserva la fecha y el equipo.`));
          out.push(L(`Saldo de ${pct(100 - dep)}% (${M(m.total * (100 - dep) / 100)}) na entrega final do material.`, `Saldo del ${pct(100 - dep)}% (${M(m.total * (100 - dep) / 100)}) a la entrega final del material.`));
        } else out.push(L(`${M(m.total)} na entrega final do material.`, `${M(m.total)} a la entrega final del material.`));
      }
      return out;
    }
    if (!pi) return out;
    const one = pi.per && pi.per.one ? pi.per.one[lang] : '';
    const evTxt = (n) => (n === 1 ? L('30 dias', '30 días') : L(`${n} meses`, `${n} meses`));
    if (pi.pay === 'month') {
      out.push(L(`Mensalidade de ${M(m.per)}, com vencimento todo dia ${day}. A primeira é paga na assinatura deste contrato.`, `Mensualidad de ${M(m.per)}, con vencimiento el día ${day} de cada mes. La primera se paga a la firma de este contrato.`));
      if (pi.term) out.push(L(`São ${pi.term} mensalidades no prazo do contrato, somando ${M(m.per * pi.term)}.`, `Son ${pi.term} mensualidades en el plazo del contrato, que suman ${M(m.per * pi.term)}.`));
    } else if (pi.every) {
      out.push(L(`${M(m.per)} a cada ${pi.every} meses, pagos no início de cada período; o primeiro na assinatura deste contrato.`, `${M(m.per)} cada ${pi.every} meses, pagados al inicio de cada período; el primero a la firma de este contrato.`));
      if (pi.term) out.push(L(`São ${pi.term} pagamentos no prazo do contrato, somando ${M(m.per * pi.term)}.`, `Son ${pi.term} pagos en el plazo del contrato, que suman ${M(m.per * pi.term)}.`));
    } else if (pi.pay === 'split') {
      out.push(L(`${pi.inst} parcelas iguais de ${M(m.per / pi.inst)}: a primeira na assinatura deste contrato e as demais a cada ${evTxt(pi.splitEvery)}.`, `${pi.inst} cuotas iguales de ${M(m.per / pi.inst)}: la primera a la firma de este contrato y las demás cada ${evTxt(pi.splitEvery)}.`));
    } else if (pi.pay === 'custom') {
      pi.parts.forEach((x, i) => out.push(L(`Parcela ${i + 1}: ${M(x.value)}${x.when ? ', ' + x.when : ''}.`, `Cuota ${i + 1}: ${M(x.value)}${x.when ? ', ' + x.when : ''}.`)));
    } else {
      out.push(L(`${M(m.per)} à vista, na assinatura deste contrato.`, `${M(m.per)} al contado, a la firma de este contrato.`));
    }
    if (m.extrasOnce) out.push(L(`Opcionais contratados: ${M(m.extrasOnce)}, junto com o primeiro pagamento.`, `Opcionales contratados: ${M(m.extrasOnce)}, junto con el primer pago.`));
    return out;
  };

  // ---------- qualificação das partes ----------
  CT.qualify = function (x, lang, role) {
    const L = (a, b) => (lang === 'es' ? b : a);
    const e = [];
    const doc = x.doc ? `${CT.docLabel(x.docType, lang)} ${L('nº', 'N.º')} ${x.doc}` : '';
    // endereço sem repetir cidade/país que já estão escritos
    const ap = [];
    [x.address, x.city, x.countryName].forEach((t) => { t = String(t || '').trim(); if (t && !ap.some((a) => a.toLowerCase().includes(t.toLowerCase()))) ap.push(t); });
    const addr = x.address ? ap.join(', ') : '________' + (ap.length ? ', ' + ap.join(', ') : '');
    if (x.kind === 'pf') {
      e.push(`<b>${esc(x.legalName || '________')}</b>`);
      if (doc) e.push(esc(doc));
      if (addr) e.push(L('residente em ', 'domiciliado/a en ') + esc(addr));
    } else {
      e.push(`<b>${esc(x.legalName || '________')}</b>`);
      if (doc) e.push(esc(doc));
      if (addr) e.push(L('com sede em ', 'con domicilio en ') + esc(addr));
      if (x.repName) e.push(L('representada por ', 'representada por ') + esc(x.repName) + (x.repRole ? ', ' + esc(x.repRole) : '') + (x.repDoc ? `, ${CT.docLabel(x.repDocType || 'ci', lang)} ${L('nº', 'N.º')} ${esc(x.repDoc)}` : ''));
    }
    const ct = [x.email, x.phone].filter(Boolean).join(' · ');
    if (ct) e.push(L('contato: ', 'contacto: ') + esc(ct));
    return `${e.join(', ')}, ${L('doravante', 'en adelante')} <b>${role}</b>.`;
  };

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  CT.esc = esc;

  // texto efetivo de uma cláusula (personalizado no contrato > padrão salvo > padrão do app)
  CT.textOf = function (id, lang, data, k) {
    const c = CT.byId(id);
    const ov = k && k.clauses && k.clauses.edit && k.clauses.edit[id];
    if (ov && ov.lang === lang) return { t: ov.t, x: ov.x, own: 'contract' };
    const sv = data && data.contractTexts && data.contractTexts[id] && data.contractTexts[id][lang];
    if (sv) return { t: sv.t, x: sv.x, own: 'library' };
    if (!c) { const ex = k && (k.clauses.extra || []).find((e) => e.id === id); return ex ? { t: ex.t, x: ex.x, own: 'extra' } : { t: '', x: '' }; }
    return { t: c[lang].t, x: c[lang].x, own: 'default' };
  };
  CT.applies = (c, v) => c.when.every((f) => (f[0] === '!' ? !v[f.slice(1)] : !!v[f]));

  // lista final de cláusulas (respeita desligadas e extras)
  CT.clauseList = function (ctx, v) {
    const { k, data } = ctx;
    const lang = k.lang === 'es' ? 'es' : 'pt';
    const off = Object.assign({}, data.contractOff || {}, (k.clauses && k.clauses.off) || {});
    const out = [];
    CT.CLAUSES.forEach((c) => {
      const applies = CT.applies(c, v);
      const tx = CT.textOf(c.id, lang, data, k);
      const items = CT.lines(CT.fill(tx.x, v));
      out.push({ id: c.id, t: tx.t, items, applies, on: applies && !off[c.id] && items.length > 0, own: tx.own });
    });
    ((k.clauses && k.clauses.extra) || []).forEach((e) => {
      out.push({ id: e.id, t: e.t, items: CT.lines(CT.fill(e.x, v)), applies: true, on: !off[e.id], own: 'extra', after: e.after });
    });
    // extras entram antes de "Lei aplicável e foro"
    const foro = out.findIndex((x) => x.id === 'foro');
    const extras = out.filter((x) => x.own === 'extra');
    const base = out.filter((x) => x.own !== 'extra');
    if (extras.length && foro >= 0) { const i = base.findIndex((x) => x.id === 'foro'); base.splice(i, 0, ...extras); return base; }
    return out;
  };

  // ---------- HTML do contrato ----------
  CT.build = function (ctx) {
    const { k, p, data } = ctx;
    const lang = k.lang === 'es' ? 'es' : 'pt';
    const L = (a, b) => (lang === 'es' ? b : a);
    const v = CT.vars(ctx);
    const co = data.company || {};
    const accent = (data.settings && data.settings.pdfAccent) || '#c2311e';
    const list = CT.clauseList(ctx, v).filter((c) => c.on);
    const type = CT.TYPES[k.type] || CT.TYPES.project;
    const img = ctx.img || ((id) => 'img:' + id);
    const logo = co.logo ? img(co.logo) : '';
    const prov = { kind: 'pj', legalName: co.legalName || co.name, docType: co.docType || 'ruc', doc: co.doc, address: co.address, city: co.city, countryName: co.country === 'BR' ? 'Brasil' : L('Paraguai', 'Paraguay'), repName: co.repName, repRole: co.repRole, repDoc: co.repDoc, repDocType: co.repDocType || 'ci', email: co.email, phone: co.whatsapp };
    const cl = Object.assign({}, k.client || {}, { countryName: (k.client || {}).country === 'BR' ? 'Brasil' : (k.client || {}).country === 'PY' ? L('Paraguai', 'Paraguay') : '' });
    const ROLE1 = L('CONTRATANTE', 'LA CONTRATANTE'), ROLE2 = L('CONTRATADA', 'LA CONTRATADA');
    const num = `${k.number} · v${k.ver || 1}`;
    const place = k.country === 'BR' ? (k.client && k.client.city) || v.foro : co.city || 'Ciudad del Este';
    const dateTxt = k.signDate ? CT.dateLong(k.signDate, lang) : L('____ de ______________ de ', '____ de ______________ de ') + new Date().getFullYear();

    const clauses = list.map((c, i) => `<section class="cl"><h3><span class="n">${L('Cláusula', 'Cláusula')} ${i + 1}</span>${esc(c.t)}</h3>${c.items.map((it, j) => `<p class="it"><span class="n">${i + 1}.${j + 1}</span><span>${esc(it)}</span></p>`).join('')}</section>`).join('');

    const sig = (role, x) => `<div class="sg"><div class="ln"></div><b>${esc(x.legalName || '________')}</b>${x.kind !== 'pf' && x.repName ? `<span>${esc(x.repName)}${x.repRole ? ' · ' + esc(x.repRole) : ''}</span>` : ''}<span class="mono">${esc(role)}${x.doc ? ' · ' + esc(CT.docLabel(x.docType, lang)) + ' ' + esc(x.doc) : ''}</span></div>`;
    const witnesses = k.country === 'BR' && k.sign === 'paper' ? `<div class="wit"><span class="kick">${L('Testemunhas', 'Testigos')}</span><div class="sigs">${[1, 2].map((n) => `<div class="sg"><div class="ln"></div><span>${L('Nome', 'Nombre')}:</span><span class="mono">CPF:</span></div>`).join('')}</div></div>` : '';

    const annex = CT.annex(ctx, v, lang);
    const annex2 = k.cond && k.cond.imageForm && v.pessoas ? CT.imageForm(ctx, lang) : '';

    const html = `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${esc(k.number)}</title><style>
  @font-face{font-family:"Inter Tight";src:url(fonts/inter-tight-latin-wght-normal.woff2) format("woff2");font-weight:100 900}
  @font-face{font-family:"Inter Tight";src:url(fonts/inter-tight-latin-ext-wght-normal.woff2) format("woff2");font-weight:100 900;unicode-range:U+0100-02BA,U+20A0-20C0}
  @font-face{font-family:"IBM Plex Mono";src:url(fonts/ibm-plex-mono-latin-400-normal.woff2) format("woff2");font-weight:400}
  @font-face{font-family:"IBM Plex Mono";src:url(fonts/ibm-plex-mono-latin-500-normal.woff2) format("woff2");font-weight:500}
  @page{size:A4;margin:18mm 18mm 20mm}
  *{box-sizing:border-box}
  html,body{margin:0;background:#e9e9e6}
  body{font-family:"Inter Tight",Arial,sans-serif;color:#141413;font-size:9.6pt;line-height:1.52;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .doc{width:210mm;min-height:297mm;margin:16px auto;background:#fff;padding:18mm 18mm 20mm;box-shadow:0 6px 24px -10px #0004}
  @media print{html,body{background:#fff}.doc{width:auto;min-height:0;margin:0;padding:0;box-shadow:none}}
  .mono{font-family:"IBM Plex Mono",monospace}
  .top{display:flex;align-items:center;gap:12px;padding-bottom:10px;border-bottom:1px solid #141413}
  .top img{max-height:26px;max-width:120px}
  .top .bn{font-weight:650;font-size:13pt;letter-spacing:-.02em;display:flex;align-items:center;gap:7px}
  .top .bn i{width:9px;height:9px;background:${accent};display:inline-block}
  .top .meta{margin-left:auto;font-family:"IBM Plex Mono",monospace;font-size:7.6pt;color:#55554f;text-align:right;line-height:1.4}
  .kick{font-family:"IBM Plex Mono",monospace;font-size:7.4pt;letter-spacing:.08em;text-transform:uppercase;color:#6a6a64}
  h1{font-size:17pt;line-height:1.15;letter-spacing:-.025em;font-weight:650;margin:16px 0 4px;max-width:150mm}
  .sub{color:#4f4f4a;font-size:9pt;margin-bottom:14px}
  .parts{border-top:1px solid #d3d3ce;margin:12px 0 8px}
  .pt{display:grid;grid-template-columns:30mm 1fr;gap:10px;padding:8px 0;border-bottom:1px solid #e2e2de}
  .pt .kick{padding-top:2px}
  .lead{margin:10px 0 14px}
  .cl{margin:0 0 9px}
  h3{font-size:10.2pt;font-weight:650;letter-spacing:-.01em;margin:14px 0 5px;break-after:avoid;page-break-after:avoid;display:flex;gap:10px;align-items:baseline;border-top:1px solid #e2e2de;padding-top:8px}
  h3 .n{font-family:"IBM Plex Mono",monospace;font-size:7.6pt;font-weight:500;color:${accent};letter-spacing:.04em;text-transform:uppercase;min-width:22mm}
  .it{display:grid;grid-template-columns:10mm 1fr;margin:0 0 4px;break-inside:avoid;page-break-inside:avoid;text-align:justify;hyphens:auto}
  .it .n{font-family:"IBM Plex Mono",monospace;font-size:7.6pt;color:#6a6a64;padding-top:1.5pt}
  .close{margin:18px 0 8px;break-inside:avoid}
  .sigs{display:grid;grid-template-columns:1fr 1fr;gap:16mm;margin-top:22mm;break-inside:avoid;page-break-inside:avoid}
  .sg{display:flex;flex-direction:column;gap:2px;font-size:8.8pt}
  .sg .ln{border-top:1px solid #141413;margin-bottom:4px}
  .sg span{color:#4f4f4a}.sg .mono{font-size:7.4pt}
  .wit{margin-top:14mm;break-inside:avoid}.wit .sigs{margin-top:16mm}
  .annex{break-before:page;page-break-before:always}
  .annex h2{font-size:14pt;font-weight:650;letter-spacing:-.02em;margin:6px 0 2px}
  .annex .src{font-family:"IBM Plex Mono",monospace;font-size:7.6pt;color:#6a6a64;margin-bottom:12px}
  table{width:100%;border-collapse:collapse;font-size:8.8pt;margin:6px 0 12px}
  th{font-family:"IBM Plex Mono",monospace;font-size:7pt;letter-spacing:.06em;text-transform:uppercase;color:#6a6a64;font-weight:500;text-align:left;border-bottom:1px solid #141413;padding:4px 6px 4px 0}
  td{border-bottom:1px solid #e2e2de;padding:5px 6px 5px 0;vertical-align:top}
  td.r,th.r{text-align:right;padding-right:0}
  td .d{display:block;color:#6a6a64;font-size:8pt}
  tr.tot td{border-bottom:1px solid #141413;font-weight:650}
  .plan{border:1px solid #d3d3ce;padding:8px 10px;margin:6px 0 12px;font-size:9pt}
  .plan b{font-weight:650}
  .h4{font-family:"IBM Plex Mono",monospace;font-size:7.4pt;letter-spacing:.08em;text-transform:uppercase;color:#6a6a64;margin:14px 0 2px}
  .form p{margin:0 0 8px}
  .blank{display:inline-block;min-width:60mm;border-bottom:1px solid #141413}
</style></head><body><div class="doc">
  <div class="top">${logo ? `<img src="${logo}" alt="">` : `<span class="bn"><i></i>${esc(co.name || 'Viva Films')}</span>`}<div class="meta">${esc(num)}<br>${esc(L('Proposta', 'Propuesta'))} ${esc(p.number)} · v${esc(v.versao)}</div></div>
  <h1>${esc(type.title[lang])}</h1>
  <div class="sub">${esc(v.objeto)}${v.plano ? ' · ' + esc(v.plano) : ''}</div>
  <div class="parts">
    <div class="pt"><span class="kick">${esc(L('Contratante', 'Contratante'))}</span><div>${CT.qualify(cl, lang, ROLE1)}</div></div>
    <div class="pt"><span class="kick">${esc(L('Contratada', 'Contratada'))}</span><div>${CT.qualify(prov, lang, ROLE2)}</div></div>
  </div>
  <p class="lead">${esc(L('As partes acima celebram este contrato, que se rege pelas cláusulas a seguir.', 'Las partes arriba identificadas celebran este contrato, que se rige por las cláusulas siguientes.'))}</p>
  ${clauses}
  <div class="close"><p>${esc(L('E, por estarem de acordo, as partes assinam este contrato', 'Y, estando de acuerdo, las partes firman este contrato'))}${v.eletronica ? esc(L(' eletronicamente.', ' electrónicamente.')) : esc(L(' em duas vias de igual teor.', ' en dos ejemplares de igual tenor.'))}</p>
  <p>${esc(place)}, ${esc(dateTxt)}.</p>
  <div class="sigs">${sig(ROLE1, cl)}${sig(ROLE2, prov)}</div>${witnesses}</div>
  ${annex}
  ${annex2}
</div></body></html>`;
    return { html, clauses: list.length, footer: `${k.number} v${k.ver || 1} · ${(co.name || '')} × ${(cl.legalName || '')}` };
  };

  // Anexo I: o que foi aprovado
  CT.annex = function (ctx, v, lang) {
    const { k, p, data } = ctx;
    const L = (a, b) => (lang === 'es' ? b : a);
    const fx = ctx.fx;
    const cur = k.cur || p.base || 'BRL';
    const M = (x) => C.fmtMoney(C.conv(x, p.base || 'BRL', cur, fx), cur, { cents: true });
    const PDF = window.ProposalPdf;
    const pp = PDF ? PDF.fillTags(p, PDF.tagNames(p, data)) : p;
    const m = CT.money(k, pp);
    let body = '';
    if (pp.kind === 'packages' && m.pk) {
      const pk = m.pk, pi = m.pi;
      const items = (pk.items || []).filter((it) => it.text);
      const perTxt = pi.recurring ? `${M(pi.price)}${pi.per.short[lang]}` : M(pi.price);
      body += `<div class="plan"><b>${esc(pk.name || L('Plano', 'Plan'))}</b> — ${esc(perTxt)}${pi.months ? ` · ${pi.months} ${pi.months === 1 ? L('mês', 'mes') : 'meses'}` : ''}${pi.inst > 1 ? ` · ${pi.inst}× ${esc(M(pi.perPay))}` : ''}${pk.tagline ? `<br><span style="color:#4f4f4a">${esc(pk.tagline)}</span>` : ''}</div>`;
      body += `<table><thead><tr><th style="width:14mm">${L('Qtd.', 'Cant.')}</th><th>${L('Entrega', 'Entrega')}</th><th>${L('Frequência', 'Frecuencia')}</th></tr></thead><tbody>${items.map((it) => `<tr><td class="mono">${it.qty === '' || it.qty == null ? '—' : esc(C.fmtNum(C.n0(it.qty), C.n0(it.qty) % 1 ? 1 : 0)) + '×'}</td><td>${esc(it.text)}</td><td>${esc(it.freq && it.freq !== 'none' ? C.FREQS[it.freq][lang] : '')}</td></tr>`).join('')}</tbody></table>`;
      if (pk.note) body += `<p>${esc(pk.note)}</p>`;
    } else if (pp.kind === 'project') {
      const t = m.tt || C.projectTotals(pp);
      body += pp.groups.filter((g) => (g.items || []).some((it) => it.name)).map((g) => `<div class="h4">${esc(g.title || '')}</div><table><thead><tr><th>${L('Item', 'Ítem')}</th><th style="width:16mm" class="r">${L('Qtd.', 'Cant.')}</th><th style="width:30mm" class="r">${L('Total', 'Total')}</th></tr></thead><tbody>${g.items.filter((it) => it.name).map((it) => `<tr><td>${esc(it.name)}${it.desc ? `<span class="d">${esc(it.desc)}</span>` : ''}</td><td class="r mono">${esc(C.fmtNum(C.n0(it.qty === '' ? 1 : it.qty), 0))}${it.unit ? ' ' + esc(it.unit) : ''}</td><td class="r mono">${esc(M(C.itemTotal(it)))}</td></tr>`).join('')}</tbody></table>`).join('');
      body += `<table><tbody>${t.discount ? `<tr><td>${L('Desconto', 'Descuento')}${pp.discount && pp.discount.label ? ' · ' + esc(pp.discount.label) : ''}</td><td class="r mono">−${esc(M(t.discount))}</td></tr>` : ''}${(pp.fees || []).filter((f) => C.n0(f.value)).map((f) => `<tr><td>${esc(f.name)}</td><td class="r mono">${esc(M(C.n0(f.value)))}</td></tr>`).join('')}<tr class="tot"><td>${L('Total dos serviços', 'Total de los servicios')}</td><td class="r mono">${esc(M(t.total))}</td></tr></tbody></table>`;
    }
    if (m.extras.length) body += `<div class="h4">${L('Opcionais contratados', 'Opcionales contratados')}</div><table><tbody>${m.extras.map((x) => `<tr><td>${esc(x.name)}${x.desc ? `<span class="d">${esc(x.desc)}</span>` : ''}</td><td class="r mono">${esc(M(C.n0(x.price)))}${x.period && x.period !== 'once' ? esc(C.PERIODS[x.period].short[lang]) : ''}</td></tr>`).join('')}</tbody></table>`;
    const tl = (pp.timeline || []).filter((x) => x.stage);
    if (tl.length && !CT.isRec(k.type)) body += `<div class="h4">${L('Cronograma previsto', 'Cronograma previsto')}</div><table><tbody>${tl.map((x) => `<tr><td>${esc(x.stage)}${x.desc ? `<span class="d">${esc(x.desc)}</span>` : ''}</td><td class="r">${esc(x.when || '')}</td></tr>`).join('')}</tbody></table>`;
    const dl = String(pp.deliverables || '').split('\n').map((x) => x.trim()).filter(Boolean);
    if (dl.length) body += `<div class="h4">${L('Entregáveis', 'Entregables')}</div><table><tbody>${dl.map((x) => `<tr><td>${esc(x.replace(/^[-•·]\s*/, ''))}</td></tr>`).join('')}</tbody></table>`;
    return `<div class="annex"><span class="kick">${L('Anexo I', 'Anexo I')}</span><h2>${L('Escopo aprovado', 'Alcance aprobado')}</h2><div class="src">${L('Proposta', 'Propuesta')} ${esc(p.number)} · v${esc(v.versao)} · ${esc(k.number)}</div>${body || `<p>${L('Ver proposta.', 'Ver propuesta.')}</p>`}</div>`;
  };

  // Anexo II: modelo de autorização de uso de imagem
  CT.imageForm = function (ctx, lang) {
    const { k, data } = ctx;
    const L = (a, b) => (lang === 'es' ? b : a);
    const co = data.company || {};
    const bl = '<span class="blank">&nbsp;</span>';
    return `<div class="annex form"><span class="kick">${L('Anexo II', 'Anexo II')}</span><h2>${L('Autorização de uso de imagem e voz', 'Autorización de uso de imagen y voz')}</h2><div class="src">${esc(k.number)}</div>
      <p>${L('Eu,', 'Yo,')} ${bl}, ${L('documento nº', 'documento N.º')} ${bl}, ${L('autorizo', 'autorizo')} ${esc((k.client || {}).legalName || '________')} ${L('e', 'y')} ${esc(co.legalName || co.name || '')} ${L('a usar, sem custo, minha imagem e voz captadas na gravação de', 'a utilizar, sin costo, mi imagen y voz captadas en la grabación de')} ${bl}, ${L('nos materiais e mídias previstos no contrato', 'en los materiales y medios previstos en el contrato')} ${esc(k.number)}.</p>
      <p>${L('Esta autorização vale pelo prazo de uso do material previsto no contrato, no território ali indicado, e não permite uso que prejudique minha honra ou reputação.', 'Esta autorización rige por el plazo de uso del material previsto en el contrato, en el territorio allí indicado, y no permite usos que perjudiquen mi honor o reputación.')}</p>
      <p>${L('Se menor de idade, assina o responsável legal:', 'Si es menor de edad, firma el responsable legal:')} ${bl}</p>
      <p>${L('Local e data:', 'Lugar y fecha:')} ${bl}</p>
      <div class="sigs" style="grid-template-columns:1fr 1fr"><div class="sg"><div class="ln"></div><span>${L('Assinatura', 'Firma')}</span></div><div></div></div></div>`;
  };
})();
