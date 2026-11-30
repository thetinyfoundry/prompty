var PROMPTY_BUILTIN_SECTIONS = [
  {
    "id": "Email",
    "label": "Mail"
  },
  {
    "id": "Coding & Architettura",
    "label": "Coding"
  },
  {
    "id": "Scrittura",
    "label": "Scrittura"
  }
];

var DEFAULT_SYSTEM_PROMPTS = [
  {
    "id": "starter_email_breve",
    "title": "Scrivi un’email chiara",
    "category": "Email",
    "icon": "mail",
    "triggers": [
      "email"
    ],
    "text": "Scrivi un’email a [destinatario] per [obiettivo]. Usa un tono [tono]. Includi [informazioni essenziali] e chiudi con la prossima azione che desidero. Proponi anche un oggetto breve."
  },
  {
    "id": "starter_email_followup",
    "title": "Invia un sollecito gentile",
    "category": "Email",
    "icon": "mail",
    "triggers": [
      "sollecito"
    ],
    "text": "Prepara un breve follow-up per [destinatario] su [argomento]. Ricorda il punto in sospeso, chiedi [azione] entro [data, se applicabile] e lascia spazio per indicare eventuali impedimenti."
  },
  {
    "id": "starter_coding_review",
    "title": "Controlla una modifica al codice",
    "category": "Coding & Architettura",
    "icon": "code",
    "triggers": [
      "review del codice"
    ],
    "text": "Esamina questo codice rispetto al comportamento atteso: [obiettivo]. Segnala problemi riproducibili ed edge case, proponi la modifica minima e indica come verificarla. Codice: [incolla il codice]."
  },
  {
    "id": "starter_coding_bug",
    "title": "Diagnostica un errore",
    "category": "Coding & Architettura",
    "icon": "code",
    "triggers": [
      "diagnosi"
    ],
    "text": "Aiutami a diagnosticare [errore]. Atteso: [comportamento]. Osservato: [comportamento]. Ambiente: [stack e versione]. Parti dai controlli più rapidi. Per ogni causa plausibile, indica quale osservazione permetterebbe di confermarla o scartarla."
  },
  {
    "id": "starter_writing_revise",
    "title": "Rendi un testo più leggibile",
    "category": "Scrittura",
    "icon": "bookmark",
    "triggers": [
      "revisione testo"
    ],
    "text": "Riscrivi il testo per [lettore] e mantieni il significato, i dati e il tono richiesto: [tono]. Semplifica le frasi che rallentano la lettura e mantieni i dettagli necessari. Testo: [incolla qui]."
  },
  {
    "id": "starter_writing_outline",
    "title": "Dai una struttura alle note",
    "category": "Scrittura",
    "icon": "bookmark",
    "triggers": [
      "scaletta"
    ],
    "text": "Organizza queste note in una scaletta per [formato] destinata a [lettore]. Metti prima ciò che gli serve per capire il tema. Raggruppa i punti correlati e indica i passaggi in cui mancano esempi o dati. Note: [incolla qui]."
  }
];
