/* GreenScan · Atelier · Reisen
 *
 * Eine Reise ist eine Liste von Schritten. Je Schritt EIN Satz; der Kern fliegt zur Szene, stellt Regler, waehlt das Teil
 * und hebt einen Stoff hervor. Man kann jederzeit anhalten, drehen und zoomen.
 *
 *   GSAtelier.reise({ id, titel, satz, schritte: [ { szene, teil?, regler?: { id: wert }, folge?: stoff, satz, dauer?: Sekunden } ] })
 *
 * Fehlt die Szene eines Schritts noch, ueberspringt der Kern ihn. Wer eine Szene baut, haengt ihre Schritte hier ein
 * (gleiche `id` ersetzt die Reise) und schreibt die Saetze in fuenf Sprachen dazu. Schluessel beginnen mit r_.
 */
(function () {
  'use strict';
  var A = window.GSAtelier;
  if (!A) return;

  A.reise({
    id: 'licht', titel: 'r_li_titel', satz: 'r_li_satz',
    schritte: [
      { szene: 'baum', regler: { baum: 'buche', jahr: 'sommer' }, satz: 'r_li_1', dauer: 8 },
      { szene: 'baum', teil: 'blaetter', folge: 'licht', satz: 'r_li_2', dauer: 8 },
      { szene: 'blatt', teil: 'spreite', regler: { form: 'buche' }, satz: 'r_li_3', dauer: 8 },
      { szene: 'blatt-innen', regler: { zeit: 'tag', trocken: false }, satz: 'r_li_4', dauer: 9 },
      { szene: 'blatt-innen', teil: 'palisade', folge: 'licht', satz: 'r_li_5', dauer: 9 },
      { szene: 'zelle', teil: 'chloroplast', regler: { licht: 'mittel' }, satz: 'r_li_6', dauer: 9 },
      { szene: 'chloroplast', teil: 'granum', regler: { zeit: 'tag' }, satz: 'r_li_7', dauer: 9 },
      { szene: 'thylakoid', regler: { licht: 'hell', schritt: 'alles' }, folge: 'licht', satz: 'r_li_8', dauer: 10 },
      { szene: 'thylakoid', teil: 'synthase', folge: 'atp', satz: 'r_li_9', dauer: 10 },
      { szene: 'chloroplast', teil: 'calvin', folge: 'zucker', satz: 'r_li_10', dauer: 10 },
      { szene: 'baum', regler: { baum: 'buche', jahr: 'sommer' }, folge: 'zucker', satz: 'r_li_11', dauer: 11 }
    ]
  });

  A.reise({
    id: 'sauerstoff', titel: 'r_o2_titel', satz: 'r_o2_satz',
    schritte: [
      { szene: 'blatt-innen', regler: { zeit: 'tag', trocken: false }, satz: 'r_o2_1', dauer: 8 },
      { szene: 'blatt-innen', teil: 'blattgruen', folge: 'licht', satz: 'r_o2_2', dauer: 8 },
      { szene: 'thylakoid', teil: 'wasser', regler: { licht: 'hell', schritt: 's2' }, folge: 'o2', satz: 'r_o2_3', dauer: 11 },
      { szene: 'chloroplast', teil: 'aussen', regler: { zeit: 'tag' }, folge: 'o2', satz: 'r_o2_4', dauer: 9 },
      { szene: 'blatt-innen', teil: 'palisade', folge: 'o2', satz: 'r_o2_5', dauer: 9 },
      { szene: 'blatt-innen', teil: 'luft', folge: 'o2', satz: 'r_o2_6', dauer: 8 },
      { szene: 'blatt-innen', teil: 'spalt', folge: 'o2', satz: 'r_o2_7', dauer: 8 },
      { szene: 'blatt-innen', teil: 'spalt', folge: 'co2', satz: 'r_o2_8', dauer: 8 },
      { szene: 'blatt-innen', teil: 'spalt', regler: { zeit: 'nacht' }, folge: 'o2', satz: 'r_o2_9', dauer: 10 },
      { szene: 'blatt-innen', regler: { zeit: 'tag' }, satz: 'r_o2_10', dauer: 9 }
    ]
  });

  A.reise({
    id: 'wasser', titel: 'r_wa_titel', satz: 'r_wa_satz',
    schritte: [
      { szene: 'wurzel', regler: { form: 'pfahl', regen: true }, folge: 'wasser', satz: 'r_wa_1', dauer: 9 },
      { szene: 'wurzelspitze', teil: 'haar', folge: 'wasser', satz: 'r_wa_2', dauer: 9 },
      { szene: 'wurzelspitze', teil: 'endodermis', regler: { weg: 'apoplast' }, folge: 'wasser', satz: 'r_wa_3', dauer: 11 },
      { szene: 'wurzelspitze', teil: 'holz', folge: 'wasser', satz: 'r_wa_4', dauer: 8 },
      { szene: 'stamm', teil: 'splint', folge: 'wasser', satz: 'r_wa_5', dauer: 9 },
      { szene: 'leitung', teil: 'faden', folge: 'wasser', satz: 'r_wa_6', dauer: 11 },
      { szene: 'blatt', teil: 'netz', regler: { form: 'buche' }, folge: 'wasser', satz: 'r_wa_7', dauer: 9 },
      { szene: 'blatt-innen', teil: 'spalt', regler: { zeit: 'tag', trocken: false }, folge: 'wasser', satz: 'r_wa_8', dauer: 9 },
      { szene: 'blatt-innen', teil: 'schliess', regler: { trocken: true }, folge: 'wasser', satz: 'r_wa_9', dauer: 10 },
      { szene: 'baum', regler: { baum: 'buche', jahr: 'sommer' }, folge: 'wasser', satz: 'r_wa_10', dauer: 11 }
    ]
  });

  A.reise({
    id: 'bluete', titel: 'r_bu_titel', satz: 'r_bu_satz',
    schritte: [
      { szene: 'bluete', regler: { auf: 0, pollen: 0, schnitt: false }, satz: 'r_bu_1', dauer: 8 },
      { szene: 'bluete', teil: 'krone', regler: { auf: 1 }, satz: 'r_bu_2', dauer: 9 },
      { szene: 'bluete', teil: 'nektar', satz: 'r_bu_3', dauer: 8 },
      { szene: 'bluete', teil: 'staubbeutel', satz: 'r_bu_4', dauer: 9 },
      { szene: 'bluete', teil: 'narbe', regler: { pollen: 0.12 }, satz: 'r_bu_5', dauer: 9 },
      { szene: 'bluete', teil: 'griffel', regler: { pollen: 0.5 }, satz: 'r_bu_6', dauer: 11 },
      { szene: 'bluete', teil: 'samenanlage', regler: { pollen: 1 }, satz: 'r_bu_7', dauer: 11 },
      { szene: 'bluete', teil: 'fruchtknoten', satz: 'r_bu_8', dauer: 10 }
    ]
  });

  A.reise({
    id: 'spore', titel: 'r_sp_titel', satz: 'r_sp_satz',
    schritte: [
      { szene: 'lamelle', teil: 'spore', regler: { zeit: 'lupe', luft: 'feucht' }, folge: 'spore', satz: 'r_sp_1', dauer: 9 },
      { szene: 'lamelle', teil: 'tropfen', folge: 'wasser', satz: 'r_sp_2', dauer: 11 },
      { szene: 'pilz', regler: { reife: 1, schnitt: false }, folge: 'spore', satz: 'r_sp_3', dauer: 9 },
      { szene: 'myzel', teil: 'keim', regler: { zeit: 12 }, satz: 'r_sp_4', dauer: 10 },
      { szene: 'myzel', teil: 'zweig', regler: { zeit: 40 }, folge: 'zucker', satz: 'r_sp_5', dauer: 9 },
      { szene: 'myzel', teil: 'fusion', regler: { zeit: 65 }, satz: 'r_sp_6', dauer: 11 },
      { szene: 'myzel', teil: 'anlage', regler: { zeit: 100 }, satz: 'r_sp_7', dauer: 10 },
      { szene: 'pilz', regler: { reife: 0.3 }, satz: 'r_sp_8', dauer: 10 },
      { szene: 'pilz', teil: 'unterseite', regler: { reife: 1 }, folge: 'spore', satz: 'r_sp_9', dauer: 9 }
    ]
  });

  A.reise({
    id: 'netz', titel: 'r_ne_titel', satz: 'r_ne_satz',
    schritte: [
      { szene: 'pilz', teil: 'myzel', regler: { reife: 1, schnitt: false }, satz: 'r_ne_1', dauer: 10 },
      { szene: 'myzel', teil: 'spitze', regler: { zeit: 100 }, satz: 'r_ne_2', dauer: 9 },
      { szene: 'wurzelspitze', teil: 'pilz', satz: 'r_ne_3', dauer: 9 },
      { szene: 'mykorrhiza', teil: 'mantel', regler: { pilz: 'mit' }, satz: 'r_ne_4', dauer: 8 },
      { szene: 'mykorrhiza', teil: 'netz', satz: 'r_ne_5', dauer: 9 },
      { szene: 'mykorrhiza', teil: 'tausch', folge: 'mineral', satz: 'r_ne_6', dauer: 9 },
      { szene: 'mykorrhiza', teil: 'tausch', folge: 'zucker', satz: 'r_ne_7', dauer: 8 },
      { szene: 'mykorrhiza', regler: { pilz: 'ohne' }, satz: 'r_ne_8', dauer: 8 },
      { szene: 'baum', teil: 'wurzeln', regler: { baum: 'buche', jahr: 'sommer' }, folge: 'mineral', satz: 'r_ne_9', dauer: 10 }
    ]
  });

  A.texte({
    r_li_titel: { de: 'Vom Baum zum Licht', fr: 'De l’arbre à la lumière', it: 'Dall’albero alla luce', en: 'From tree to light', es: 'Del árbol a la luz' },
    r_li_satz: {
      de: 'Immer tiefer hinein, bis dorthin, wo die Pflanze das Licht einfängt.',
      fr: 'Toujours plus profond, jusqu’à l’endroit où la plante capte la lumière.',
      it: 'Sempre più in profondità, fin dove la pianta cattura la luce.',
      en: 'Deeper and deeper, to the place where the plant catches the light.',
      es: 'Cada vez más adentro, hasta donde la planta capta la luz.'
    },
    r_o2_titel: { de: 'Folge dem Sauerstoff', fr: 'Suis l’oxygène', it: 'Segui l’ossigeno', en: 'Follow the oxygen', es: 'Sigue el oxígeno' },
    r_o2_satz: {
      de: 'Vom Ort, an dem er entsteht, bis in die Luft.',
      fr: 'De l’endroit où il naît jusqu’à l’air.',
      it: 'Dal punto in cui nasce fino all’aria.',
      en: 'From where it is made to the open air.',
      es: 'Desde donde se forma hasta el aire.'
    },
    r_wa_titel: { de: 'Der Weg des Wassers', fr: 'Le chemin de l’eau', it: 'Il viaggio dell’acqua', en: 'The path of water', es: 'El camino del agua' },
    r_wa_satz: {
      de: 'Vom Regen im Boden bis hinaus aus dem Blatt.',
      fr: 'De la pluie dans le sol jusqu’à la sortie de la feuille.',
      it: 'Dalla pioggia nel suolo fino all’uscita dalla foglia.',
      en: 'From rain in the soil all the way out of the leaf.',
      es: 'De la lluvia en el suelo hasta salir por la hoja.'
    },
    r_bu_titel: {
      de: 'Von der Blüte zur Kirsche',
      fr: 'De la fleur à la cerise',
      it: 'Dal fiore alla ciliegia',
      en: 'From flower to cherry',
      es: 'De la flor a la cereza'
    },
    r_bu_satz: {
      de: 'Eine Knospe geht auf, eine Biene kommt vorbei, und Tage später beginnt eine Kirsche zu wachsen.',
      fr: 'Un bouton s’ouvre, une abeille passe, et quelques jours plus tard une cerise commence à grandir.',
      it: 'Un bocciolo si apre, passa un’ape e, qualche giorno dopo, comincia a crescere una ciliegia.',
      en: 'A bud opens, a bee passes by, and days later a cherry begins to grow.',
      es: 'Un capullo se abre, pasa una abeja y, días después, empieza a crecer una cereza.'
    },
    r_bu_1: {
      de: 'Eine Knospe am Kirschbaum. Fünf Kelchblätter umhüllen und schützen sie.',
      fr: 'Un bouton de cerisier. Cinq sépales l’enveloppent et le protègent.',
      it: 'Un bocciolo di ciliegio. Cinque sepali lo avvolgono e lo proteggono.',
      en: 'A bud on a cherry tree. Five sepals wrap and protect it.',
      es: 'Un capullo de cerezo. Cinco sépalos lo envuelven y lo protegen.'
    },
    r_bu_2: {
      de: 'Sie blüht auf. Die weissen Kronblätter locken Insekten an.',
      fr: 'Il s’épanouit. Les pétales blancs attirent les insectes.',
      it: 'Il fiore si apre. I petali bianchi attirano gli insetti.',
      en: 'It opens. The white petals attract insects.',
      es: 'Se abre. Los pétalos blancos atraen a los insectos.'
    },
    r_bu_3: {
      de: 'Der Blütenbecher gibt Nektar ab, einen zuckerhaltigen Saft. Ihn sammeln die Bienen.',
      fr: 'Le réceptacle en coupe libère du nectar, un liquide sucré. Les abeilles le récoltent.',
      it: 'La coppa fiorale libera nettare, un liquido zuccherino. Le api lo raccolgono.',
      en: 'The floral cup releases nectar, a sugary liquid. Bees collect it.',
      es: 'La copa floral libera néctar, un líquido azucarado. Las abejas lo recogen.'
    },
    r_bu_4: {
      de: 'Dabei bleibt Pollen aus den Staubbeuteln an ihnen hängen. So reist er zur nächsten Blüte.',
      fr: 'Le pollen des anthères s’accroche alors à elles. C’est ainsi qu’il voyage jusqu’à la fleur suivante.',
      it: 'Intanto il polline delle antere si attacca a loro. Così viaggia fino al fiore successivo.',
      en: 'Meanwhile pollen from the anthers clings to them. That is how it travels to the next flower.',
      es: 'Entonces el polen de las anteras se les adhiere. Así viaja hasta la flor siguiente.'
    },
    r_bu_5: {
      de: 'Hier hat eine Biene Pollen eines anderen Kirschbaums gebracht. Er haftet auf der Narbe.',
      fr: 'Ici, une abeille a apporté le pollen d’un autre cerisier. Il adhère au stigmate.',
      it: 'Qui un’ape ha portato il polline di un altro ciliegio. Aderisce allo stigma.',
      en: 'Here a bee has brought pollen from another cherry tree. It sticks to the stigma.',
      es: 'Aquí una abeja ha traído polen de otro cerezo. Se adhiere al estigma.'
    },
    r_bu_6: {
      de: 'Das Korn keimt. Sein Schlauch wächst durch den Griffel hinunter, in der Natur zwei bis drei Tage lang.',
      fr: 'Le grain germe. Son tube descend à travers le style ; dans la nature, cela prend deux à trois jours.',
      it: 'Il granello germina. Il suo tubetto scende attraverso lo stilo, in natura in due o tre giorni.',
      en: 'The grain germinates. Its tube grows down through the style, which takes two to three days in nature.',
      es: 'El grano germina. Su tubo baja por el estilo; en la naturaleza tarda de dos a tres días.'
    },
    r_bu_7: {
      de: 'Am Ziel verschmilzt eine Spermazelle mit der Eizelle. Daraus entsteht der Keimling.',
      fr: 'Au bout du chemin, une cellule spermatique fusionne avec l’oosphère. L’embryon en naît.',
      it: 'Alla fine del percorso una cellula spermatica si fonde con la cellula uovo. Ne nasce l’embrione.',
      en: 'At the end of the way a sperm cell fuses with the egg cell. This forms the embryo.',
      es: 'Al final del camino, una célula espermática se une a la ovocélula. Así se forma el embrión.'
    },
    r_bu_8: {
      de: 'Jetzt wird der Fruchtknoten zur Kirsche: Aus seiner Wand entstehen Fruchtfleisch und Stein.',
      fr: 'L’ovaire devient maintenant la cerise : sa paroi donne la chair et le noyau.',
      it: 'Ora l’ovario diventa la ciliegia: dalla sua parete si formano la polpa e il nocciolo.',
      en: 'Now the ovary becomes the cherry: its wall forms the flesh and the stone.',
      es: 'Ahora el ovario se convierte en la cereza: de su pared se forman la pulpa y el hueso.'
    },
    r_sp_titel: { de: 'Von der Spore zum Pilz', fr: 'De la spore au champignon', it: 'Dalla spora al fungo', en: 'From spore to mushroom', es: 'De la espora a la seta' },
    r_sp_satz: {
      de: 'Ein Kreislauf: Sporen fliegen, keimen, wachsen – und ein neuer Pilz entsteht.',
      fr: 'Un cycle : les spores volent, germent, grandissent – et un nouveau champignon apparaît.',
      it: 'Un ciclo: le spore volano, germinano, crescono – e nasce un nuovo fungo.',
      en: 'A cycle: spores fly, germinate, grow – and a new mushroom appears.',
      es: 'Un ciclo: las esporas vuelan, germinan y crecen, y nace una nueva seta.'
    },
    r_ne_titel: { de: 'Das Netz im Boden', fr: 'Le réseau dans le sol', it: 'La rete nel suolo', en: 'The web in the soil', es: 'La red en el suelo' },
    r_ne_satz: {
      de: 'Wie Pilz und Baum unter der Erde zusammenleben.',
      fr: 'Comment le champignon et l’arbre vivent ensemble sous terre.',
      it: 'Come fungo e albero vivono insieme sotto terra.',
      en: 'How fungus and tree live together underground.',
      es: 'Cómo viven juntos el hongo y el árbol bajo tierra.'
    },
    r_li_1: {
      de: 'Eine junge Buche im Sommer. Von hier aus gehen wir immer tiefer hinein.',
      fr: 'Un jeune hêtre en été. D’ici, nous allons toujours plus profond.',
      it: 'Un giovane faggio in estate. Da qui entriamo sempre più in profondità.',
      en: 'A young beech in summer. From here we go deeper and deeper.',
      es: 'Un haya joven en verano. Desde aquí entramos cada vez más adentro.'
    },
    r_li_2: {
      de: 'Die Krone hält ihre Blätter ins Licht. Es liefert die Energie für alles, was jetzt kommt.',
      fr: 'La couronne tend ses feuilles vers la lumière. La lumière fournit l’énergie de tout ce qui suit.',
      it: 'La chioma tende le foglie verso la luce. È la luce a fornire l’energia per tutto ciò che segue.',
      en: 'The crown holds its leaves up to the light. Light supplies the energy for everything that follows.',
      es: 'La copa expone sus hojas a la luz. La luz aporta la energía para todo lo que sigue.'
    },
    r_li_3: {
      de: 'Ein einzelnes Blatt: breit und dünn. So fängt es viel Licht, und CO₂ gelangt schnell zu jeder Zelle.',
      fr: 'Une seule feuille : large et mince. Elle capte ainsi beaucoup de lumière, et le CO₂ atteint vite chaque cellule.',
      it: 'Una singola foglia: larga e sottile. Così cattura molta luce e la CO₂ raggiunge in fretta ogni cellula.',
      en: 'A single leaf: broad and thin. That way it catches plenty of light, and CO₂ quickly reaches every cell.',
      es: 'Una sola hoja: ancha y delgada. Así capta mucha luz y el CO₂ llega pronto a cada célula.'
    },
    r_li_4: {
      de: 'Das Blatt im Querschnitt. Von oben bis unten misst es nur den Bruchteil eines Millimeters.',
      fr: 'La feuille en coupe. De haut en bas, elle ne mesure qu’une fraction de millimètre.',
      it: 'La foglia in sezione. Da sopra a sotto misura appena una frazione di millimetro.',
      en: 'The leaf in cross-section. From top to bottom it measures only a fraction of a millimetre.',
      es: 'La hoja en corte. De arriba abajo mide solo una fracción de milímetro.'
    },
    r_li_5: {
      de: 'Oben stehen die Palisadenzellen dicht an dicht. Sie fangen den grössten Teil des Lichts ein.',
      fr: 'En haut, les cellules palissadiques sont serrées les unes contre les autres. Elles captent la plus grande partie de la lumière.',
      it: 'In alto le cellule a palizzata stanno fitte una accanto all’altra. Catturano la maggior parte della luce.',
      en: 'At the top the palisade cells stand tightly side by side. They catch most of the light.',
      es: 'Arriba, las células en empalizada están muy juntas. Captan la mayor parte de la luz.'
    },
    r_li_6: {
      de: 'Eine einzelne Zelle. Ihre grünen Körner heissen Chloroplasten: Hier läuft die Fotosynthese ab.',
      fr: 'Une seule cellule. Ses grains verts s’appellent des chloroplastes : c’est ici que se fait la photosynthèse.',
      it: 'Una singola cellula. I suoi granuli verdi si chiamano cloroplasti: qui avviene la fotosintesi.',
      en: 'A single cell. Its green grains are called chloroplasts: this is where photosynthesis happens.',
      es: 'Una sola célula. Sus granos verdes se llaman cloroplastos: aquí tiene lugar la fotosíntesis.'
    },
    r_li_7: {
      de: 'Im Chloroplasten liegen feine Häutchen gestapelt wie Münzen. In ihnen sitzt das Blattgrün, das Chlorophyll.',
      fr: 'Dans le chloroplaste, de fines membranes sont empilées comme des pièces de monnaie. Elles portent le vert des feuilles, la chlorophylle.',
      it: 'Nel cloroplasto sottili membrane sono impilate come monete. Lì si trova il verde delle foglie, la clorofilla.',
      en: 'Inside the chloroplast, thin membranes are stacked like coins. They hold the green of the leaf, the chlorophyll.',
      es: 'En el cloroplasto, finas membranas se apilan como monedas. En ellas está el verde de la hoja, la clorofila.'
    },
    r_li_8: {
      de: 'Am Ziel: eine einzige Membran. Grosse Eiweisse fangen das Licht ein und geben Elektronen damit Schwung.',
      fr: 'Nous y sommes : une seule membrane. De grandes protéines captent la lumière et donnent ainsi de l’élan aux électrons.',
      it: 'Siamo arrivati: una sola membrana. Grandi proteine catturano la luce e con essa danno slancio agli elettroni.',
      en: 'We have arrived: a single membrane. Large proteins catch the light and use it to give electrons a push.',
      es: 'Hemos llegado: una sola membrana. Grandes proteínas captan la luz y con ella dan impulso a los electrones.'
    },
    r_li_9: {
      de: 'Am Ende steht eine winzige Turbine, die ATP-Synthase. Sie stellt ATP her, den Energieträger der Zelle.',
      fr: 'Au bout se trouve une minuscule turbine, l’ATP synthase. Elle produit l’ATP, le porteur d’énergie de la cellule.',
      it: 'Alla fine c’è una minuscola turbina, l’ATP sintasi. Produce l’ATP, il vettore di energia della cellula.',
      en: 'At the end stands a tiny turbine, ATP synthase. It makes ATP, the cell’s energy carrier.',
      es: 'Al final hay una turbina diminuta, la ATP sintasa. Fabrica ATP, el portador de energía de la célula.'
    },
    r_li_10: {
      de: 'Mit dieser Energie baut der Chloroplast aus CO₂ Zucker. Dieser Kreislauf heisst Calvin-Zyklus.',
      fr: 'Avec cette énergie, le chloroplaste fabrique du sucre à partir du CO₂. Ce circuit s’appelle le cycle de Calvin.',
      it: 'Con questa energia il cloroplasto costruisce zucchero a partire dalla CO₂. Questo circuito si chiama ciclo di Calvin.',
      en: 'With this energy the chloroplast builds sugar from CO₂. This loop is called the Calvin cycle.',
      es: 'Con esta energía, el cloroplasto fabrica azúcar a partir del CO₂. Este circuito se llama ciclo de Calvin.'
    },
    r_li_11: {
      de: 'Der Zucker wandert durch den ganzen Baum. Aus ihm werden Holz, Wurzeln, Blüten und Früchte – gebaut vor allem aus Luft und Wasser.',
      fr: 'Le sucre circule dans tout l’arbre. Il devient bois, racines, fleurs et fruits – construits surtout avec de l’air et de l’eau.',
      it: 'Lo zucchero viaggia per tutto l’albero. Ne nascono legno, radici, fiori e frutti – costruiti soprattutto con aria e acqua.',
      en: 'The sugar travels through the whole tree. It becomes wood, roots, flowers and fruit – built mostly from air and water.',
      es: 'El azúcar viaja por todo el árbol. De él nacen madera, raíces, flores y frutos, hechos sobre todo de aire y agua.'
    },
    r_o2_1: {
      de: 'Ein Blatt am Tag. Wir folgen dem Sauerstoff: vom Ort, an dem er entsteht, bis hinaus in die Luft.',
      fr: 'Une feuille en plein jour. Nous suivons l’oxygène : de l’endroit où il naît jusqu’à l’air libre.',
      it: 'Una foglia di giorno. Seguiamo l’ossigeno: dal punto in cui nasce fino all’aria aperta.',
      en: 'A leaf in daylight. We follow the oxygen: from where it is made out into the open air.',
      es: 'Una hoja de día. Seguimos al oxígeno: desde donde se forma hasta el aire libre.'
    },
    r_o2_2: {
      de: 'Licht trifft auf die Blattgrünkörper, die Chloroplasten. In ihnen entsteht der Sauerstoff.',
      fr: 'La lumière frappe les grains verts, les chloroplastes. C’est en eux que naît l’oxygène.',
      it: 'La luce colpisce i granuli verdi, i cloroplasti. È lì dentro che nasce l’ossigeno.',
      en: 'Light hits the green grains, the chloroplasts. The oxygen is made inside them.',
      es: 'La luz llega a los granos verdes, los cloroplastos. Dentro de ellos nace el oxígeno.'
    },
    r_o2_3: {
      de: 'Ganz innen wird Wasser zerlegt. Aus zwei Wassermolekülen entsteht ein Molekül Sauerstoff – die Pflanze selbst braucht vor allem die Elektronen.',
      fr: 'Tout au fond, l’eau est scindée. Deux molécules d’eau donnent une molécule d’oxygène – la plante, elle, a surtout besoin des électrons.',
      it: 'Nel punto più interno l’acqua viene scissa. Da due molecole d’acqua nasce una molecola di ossigeno – alla pianta servono soprattutto gli elettroni.',
      en: 'Deep inside, water is taken apart. Two water molecules give one molecule of oxygen – what the plant is really after is the electrons.',
      es: 'En lo más profundo se descompone el agua. De dos moléculas de agua nace una de oxígeno; lo que la planta necesita son sobre todo los electrones.'
    },
    r_o2_4: {
      de: 'Sauerstoff ist klein und trägt keine Ladung. Darum schlüpft er einfach durch die Hüllen des Chloroplasten hindurch.',
      fr: 'L’oxygène est petit et ne porte pas de charge électrique. Il se faufile donc simplement à travers les enveloppes du chloroplaste.',
      it: 'L’ossigeno è piccolo e non ha carica elettrica. Per questo attraversa semplicemente gli involucri del cloroplasto.',
      en: 'Oxygen is small and carries no electric charge. So it simply slips through the envelopes of the chloroplast.',
      es: 'El oxígeno es pequeño y no tiene carga eléctrica. Por eso atraviesa sin más las envolturas del cloroplasto.'
    },
    r_o2_5: {
      de: 'Der Sauerstoff verlässt die Zelle. Niemand pumpt ihn: Er verteilt sich von selbst dorthin, wo weniger davon ist (Diffusion).',
      fr: 'L’oxygène quitte la cellule. Personne ne le pompe : il se répand de lui-même là où il y en a moins (diffusion).',
      it: 'L’ossigeno lascia la cellula. Nessuno lo pompa: si diffonde da solo dove ce n’è di meno (diffusione).',
      en: 'The oxygen leaves the cell. Nothing pumps it: it spreads on its own to where there is less of it (diffusion).',
      es: 'El oxígeno sale de la célula. Nadie lo bombea: se reparte solo hacia donde hay menos (difusión).'
    },
    r_o2_6: {
      de: 'Durch die Lufträume des Schwammgewebes wandert er weiter nach unten.',
      fr: 'Il continue vers le bas à travers les espaces d’air du tissu lacuneux.',
      it: 'Prosegue verso il basso attraverso gli spazi d’aria del tessuto lacunoso.',
      en: 'It moves on downwards through the air spaces of the spongy tissue.',
      es: 'Sigue hacia abajo por los espacios de aire del tejido esponjoso.'
    },
    r_o2_7: {
      de: 'Durch die Spaltöffnung verlässt er das Blatt – hinaus in die Luft, die wir atmen.',
      fr: 'Il quitte la feuille par le stomate – vers l’air que nous respirons.',
      it: 'Esce dalla foglia attraverso lo stoma – nell’aria che respiriamo.',
      en: 'It leaves the leaf through the pore – out into the air we breathe.',
      es: 'Sale de la hoja por el estoma, al aire que respiramos.'
    },
    r_o2_8: {
      de: 'Auf demselben Weg kommt CO₂ herein. Daraus und aus Wasser baut das Blatt Zucker.',
      fr: 'Le CO₂ entre par le même chemin. Avec lui et de l’eau, la feuille fabrique du sucre.',
      it: 'Per la stessa via entra la CO₂. Con questa e con l’acqua la foglia costruisce zucchero.',
      en: 'CO₂ comes in the same way. From it and from water the leaf builds sugar.',
      es: 'Por el mismo camino entra el CO₂. Con él y con agua la hoja fabrica azúcar.'
    },
    r_o2_9: {
      de: 'Nachts ruht die Fotosynthese. Die Zellen atmen weiter, wie wir: Jetzt nimmt das Blatt etwas Sauerstoff auf.',
      fr: 'La nuit, la photosynthèse s’arrête. Les cellules continuent de respirer, comme nous : la feuille absorbe alors un peu d’oxygène.',
      it: 'Di notte la fotosintesi si ferma. Le cellule continuano a respirare, come noi: ora la foglia assorbe un po’ di ossigeno.',
      en: 'At night photosynthesis rests. The cells keep respiring, as ours do: now the leaf takes in a little oxygen.',
      es: 'De noche la fotosíntesis descansa. Las células siguen respirando, como nosotros: ahora la hoja toma un poco de oxígeno.'
    },
    r_o2_10: {
      de: 'Am Morgen öffnet sich der Spalt wieder. Über den ganzen Tag gibt das Blatt viel mehr Sauerstoff ab, als es selbst verbraucht.',
      fr: 'Le matin, le stomate se rouvre. Sur toute la journée, la feuille libère bien plus d’oxygène qu’elle n’en consomme.',
      it: 'Al mattino lo stoma si riapre. Nell’arco della giornata la foglia rilascia molto più ossigeno di quanto ne consumi.',
      en: 'In the morning the pore opens again. Over the whole day the leaf gives off far more oxygen than it uses itself.',
      es: 'Por la mañana el estoma vuelve a abrirse. A lo largo del día la hoja libera mucho más oxígeno del que consume.'
    },
    r_wa_1: {
      de: 'Es regnet. Das Wasser sickert in die Poren des Bodens und füllt sie.',
      fr: 'Il pleut. L’eau s’infiltre dans les pores du sol et les remplit.',
      it: 'Piove. L’acqua penetra nei pori del suolo e li riempie.',
      en: 'It is raining. The water seeps into the pores of the soil and fills them.',
      es: 'Llueve. El agua se filtra en los poros del suelo y los llena.'
    },
    r_wa_2: {
      de: 'Feine Wurzelhaare nehmen es auf. Jedes Haar ist eine einzige, lang ausgezogene Zelle.',
      fr: 'De fins poils absorbants la captent. Chaque poil n’est qu’une seule cellule, très allongée.',
      it: 'Sottili peli radicali la assorbono. Ogni pelo è una sola cellula, molto allungata.',
      en: 'Fine root hairs take it up. Each hair is a single cell, stretched out long.',
      es: 'Finos pelos radicales la absorben. Cada pelo es una sola célula, muy alargada.'
    },
    r_wa_3: {
      de: 'Kurz vor dem Ziel sind die Zellwände abgedichtet. Hier muss alles durch eine Zelle hindurch – die Wurzel bestimmt mit, was hineinkommt.',
      fr: 'Juste avant le but, les parois sont étanches. Ici, tout doit passer par une cellule – la racine décide en partie de ce qui entre.',
      it: 'Poco prima della meta le pareti sono sigillate. Qui tutto deve passare attraverso una cellula – la radice decide in parte che cosa entra.',
      en: 'Just before the goal the cell walls are sealed. Here everything has to pass through a cell – the root has a say in what gets in.',
      es: 'Justo antes de la meta, las paredes están selladas. Aquí todo debe pasar por una célula: la raíz decide en parte qué entra.'
    },
    r_wa_4: {
      de: 'Im Holzteil beginnt der Aufstieg: in langen, hohlen Röhren.',
      fr: 'Dans le xylème commence l’ascension : dans de longs tubes creux.',
      it: 'Nello xilema comincia la salita: in lunghi tubi cavi.',
      en: 'In the xylem the climb begins: in long, hollow tubes.',
      es: 'En el xilema empieza la subida: por largos tubos huecos.'
    },
    r_wa_5: {
      de: 'Im Stamm steigt das Wasser durch das Splintholz, die äusseren, jüngeren Jahrringe.',
      fr: 'Dans le tronc, l’eau monte par l’aubier, les cernes extérieurs et plus jeunes.',
      it: 'Nel tronco l’acqua sale attraverso l’alburno, gli anelli esterni e più giovani.',
      en: 'In the trunk the water rises through the sapwood, the outer, younger annual rings.',
      es: 'En el tronco el agua sube por la albura, los anillos exteriores y más jóvenes.'
    },
    r_wa_6: {
      de: 'Kein Herz pumpt hier. Das Verdunsten in den Blättern zieht das Wasser hinauf – und die Wassermoleküle halten aneinander fest.',
      fr: 'Aucun cœur ne pompe ici. L’évaporation dans les feuilles tire l’eau vers le haut – et les molécules d’eau se tiennent les unes aux autres.',
      it: 'Qui non c’è un cuore che pompa. L’evaporazione nelle foglie tira l’acqua verso l’alto – e le molecole d’acqua si tengono unite.',
      en: 'No heart is pumping here. Evaporation in the leaves pulls the water up – and the water molecules hold on to each other.',
      es: 'Aquí no bombea ningún corazón. La evaporación en las hojas tira del agua hacia arriba, y las moléculas de agua se sujetan entre sí.'
    },
    r_wa_7: {
      de: 'Die Blattadern verteilen das Wasser bis in die feinsten Winkel des Blattes.',
      fr: 'Les nervures distribuent l’eau jusque dans les moindres recoins de la feuille.',
      it: 'Le nervature distribuiscono l’acqua fino agli angoli più minuti della foglia.',
      en: 'The leaf veins carry the water into the finest corners of the leaf.',
      es: 'Los nervios reparten el agua hasta los rincones más finos de la hoja.'
    },
    r_wa_8: {
      de: 'An den feuchten Zellwänden verdunstet es. Als Wasserdampf verlässt es das Blatt durch die Spaltöffnungen.',
      fr: 'Elle s’évapore sur les parois humides des cellules. Sous forme de vapeur, elle quitte la feuille par les stomates.',
      it: 'Evapora dalle pareti umide delle cellule. Come vapore lascia la foglia attraverso gli stomi.',
      en: 'It evaporates from the moist cell walls. As water vapour it leaves the leaf through the pores.',
      es: 'Se evapora en las paredes húmedas de las células. En forma de vapor sale de la hoja por los estomas.'
    },
    r_wa_9: {
      de: 'Wird es zu trocken, schliesst das Blatt seine Spalten. Das spart Wasser – aber auch CO₂ kommt dann kaum noch herein.',
      fr: 'S’il fait trop sec, la feuille ferme ses stomates. Cela économise l’eau – mais le CO₂ n’entre alors presque plus.',
      it: 'Se è troppo secco, la foglia chiude gli stomi. Così risparmia acqua – ma anche la CO₂ non entra quasi più.',
      en: 'When it gets too dry, the leaf closes its pores. That saves water – but hardly any CO₂ gets in either.',
      es: 'Si el ambiente está demasiado seco, la hoja cierra sus estomas. Así ahorra agua, pero tampoco entra casi CO₂.'
    },
    r_wa_10: {
      de: 'So zieht ein Baum Wasser aus dem Boden in die Luft. Eine grosse Buche kann an einem heissen Tag mehr als hundert Liter verdunsten.',
      fr: 'C’est ainsi qu’un arbre fait passer l’eau du sol dans l’air. Un grand hêtre peut évaporer plus de cent litres par une journée chaude.',
      it: 'Così un albero porta l’acqua dal suolo all’aria. Un grande faggio può far evaporare più di cento litri in una giornata calda.',
      en: 'This is how a tree draws water from the soil into the air. On a hot day a large beech can give off more than a hundred litres.',
      es: 'Así un árbol lleva el agua del suelo al aire. Un haya grande puede evaporar más de cien litros en un día caluroso.'
    },
    r_sp_1: {
      de: 'An den Lamellen unter dem Hut reifen die Sporen. Jede misst nur wenige Tausendstelmillimeter.',
      fr: 'Sur les lames, sous le chapeau, mûrissent les spores. Chacune ne mesure que quelques millièmes de millimètre.',
      it: 'Sulle lamelle sotto il cappello maturano le spore. Ognuna misura solo pochi millesimi di millimetro.',
      en: 'On the gills under the cap the spores ripen. Each one measures only a few thousandths of a millimetre.',
      es: 'En las láminas bajo el sombrero maduran las esporas. Cada una mide solo unas milésimas de milímetro.'
    },
    r_sp_2: {
      de: 'Ein winziger Wassertropfen verschmilzt mit dem Wasserfilm auf der Spore. Der Ruck schleudert sie weg, und sie fällt zwischen den Lamellen hinunter.',
      fr: 'Une minuscule goutte d’eau fusionne avec le film d’eau sur la spore. La secousse la projette, puis elle tombe entre les lames.',
      it: 'Una minuscola goccia d’acqua si fonde con il velo d’acqua sulla spora. Lo scatto la lancia via e la fa cadere tra le lamelle.',
      en: 'A tiny water drop merges with the film of water on the spore. The jolt flings it off, and it falls down between the gills.',
      es: 'Una minúscula gota de agua se une a la película de agua de la espora. El tirón la lanza y cae entre las láminas.'
    },
    r_sp_3: {
      de: 'Der Wind trägt die Sporen fort. Ein einziger Fruchtkörper kann Milliarden davon bilden.',
      fr: 'Le vent emporte les spores. Un seul sporophore peut en former des milliards.',
      it: 'Il vento porta via le spore. Un solo corpo fruttifero può formarne miliardi.',
      en: 'The wind carries the spores away. A single fruiting body can form billions of them.',
      es: 'El viento se lleva las esporas. Un solo cuerpo fructífero puede formar miles de millones.'
    },
    r_sp_4: {
      de: 'Die wenigsten finden einen guten Platz. Dort keimt die Spore: Ein feiner Faden wächst aus ihr heraus, die Hyphe.',
      fr: 'Très peu trouvent un bon endroit. Là, la spore germe : un fin filament en sort, l’hyphe.',
      it: 'Pochissime trovano un buon posto. Lì la spora germina: ne esce un filo sottile, l’ifa.',
      en: 'Very few find a good spot. There the spore germinates: a fine thread grows out of it, the hypha.',
      es: 'Muy pocas encuentran un buen lugar. Allí la espora germina: de ella sale un hilo fino, la hifa.'
    },
    r_sp_5: {
      de: 'Die Hyphe wächst an der Spitze, verzweigt sich und löst Nahrung aus Holz und Laub.',
      fr: 'L’hyphe grandit par la pointe, se ramifie et tire sa nourriture du bois et des feuilles mortes.',
      it: 'L’ifa cresce in punta, si ramifica e ricava nutrimento da legno e foglie morte.',
      en: 'The hypha grows at its tip, branches and draws food from wood and fallen leaves.',
      es: 'La hifa crece por la punta, se ramifica y obtiene alimento de la madera y la hojarasca.'
    },
    r_sp_6: {
      de: 'Treffen zwei passende Geflechte aufeinander, verschmelzen sie. Im neuen Geflecht trägt jede Zelle zwei Kerne: von jedem Partner einen.',
      fr: 'Quand deux réseaux compatibles se rencontrent, ils fusionnent. Dans le nouveau réseau, chaque cellule porte deux noyaux : un de chaque partenaire.',
      it: 'Quando due reti compatibili si incontrano, si fondono. Nella nuova rete ogni cellula porta due nuclei: uno per ciascun partner.',
      en: 'When two matching networks meet, they fuse. In the new network every cell carries two nuclei: one from each partner.',
      es: 'Cuando dos redes compatibles se encuentran, se fusionan. En la nueva red cada célula lleva dos núcleos: uno de cada red.'
    },
    r_sp_7: {
      de: 'Stimmen Feuchte und Temperatur, ballen sich die Fäden zu einem Knoten. Daraus wird ein Fruchtkörper.',
      fr: 'Si l’humidité et la température conviennent, les filaments se serrent en un nœud. Il deviendra un sporophore.',
      it: 'Se umidità e temperatura sono giuste, i fili si addensano in un nodo. Da lì nasce un corpo fruttifero.',
      en: 'When moisture and temperature are right, the threads clump into a knot. It becomes a fruiting body.',
      es: 'Si la humedad y la temperatura son adecuadas, los hilos se agrupan en un nudo. De ahí nace un cuerpo fructífero.'
    },
    r_sp_8: {
      de: 'Im Knopf ist fast alles schon angelegt. Dann streckt er sich, manchmal über Nacht: Seine Zellen füllen sich mit Wasser.',
      fr: 'Dans le bouton, presque tout est déjà en place. Puis il s’étire, parfois en une nuit : ses cellules se gorgent d’eau.',
      it: 'Nel bottone quasi tutto è già pronto. Poi si allunga, a volte in una notte: le sue cellule si riempiono d’acqua.',
      en: 'In the button almost everything is already laid out. Then it stretches, sometimes overnight: its cells fill up with water.',
      es: 'En el botón casi todo está ya formado. Luego se estira, a veces en una noche: sus células se llenan de agua.'
    },
    r_sp_9: {
      de: 'Der Hut öffnet sich, neue Sporen fallen. Der Kreis beginnt von vorn.',
      fr: 'Le chapeau s’ouvre, de nouvelles spores tombent. Le cycle recommence.',
      it: 'Il cappello si apre, cadono nuove spore. Il ciclo ricomincia.',
      en: 'The cap opens, new spores fall. The circle begins again.',
      es: 'El sombrero se abre y caen nuevas esporas. El ciclo vuelve a empezar.'
    },
    r_ne_1: {
      de: 'Was aus dem Boden schaut, ist nur der Fruchtkörper. Der eigentliche Pilz lebt darunter: ein Geflecht aus feinsten Fäden.',
      fr: 'Ce qui sort du sol n’est que le sporophore. Le véritable champignon vit dessous : un réseau de filaments très fins.',
      it: 'Ciò che spunta dal suolo è solo il corpo fruttifero. Il vero fungo vive sotto: una rete di fili sottilissimi.',
      en: 'What peeks out of the ground is only the fruiting body. The real fungus lives below: a web of the finest threads.',
      es: 'Lo que asoma del suelo es solo el cuerpo fructífero. El verdadero hongo vive debajo: una red de hilos finísimos.'
    },
    r_ne_2: {
      de: 'Die Fäden, die Hyphen, wachsen an der Spitze. Sie sind viel dünner als ein Haar und kommen in engste Poren.',
      fr: 'Ces filaments, les hyphes, poussent par la pointe. Bien plus fins qu’un cheveu, ils entrent dans les pores les plus étroits.',
      it: 'Questi fili, le ife, crescono in punta. Molto più sottili di un capello, entrano nei pori più stretti.',
      en: 'These threads, the hyphae, grow at the tip. Much thinner than a hair, they get into the narrowest pores.',
      es: 'Estos hilos, las hifas, crecen por la punta. Mucho más finos que un cabello, entran en los poros más estrechos.'
    },
    r_ne_3: {
      de: 'Viele Waldbäume leben mit solchen Pilzen zusammen. Die Fäden finden ihre feinsten Wurzeln.',
      fr: 'Beaucoup d’arbres forestiers vivent avec de tels champignons. Les filaments trouvent leurs racines les plus fines.',
      it: 'Molti alberi del bosco vivono insieme a funghi come questi. I fili trovano le loro radici più sottili.',
      en: 'Many forest trees live together with such fungi. The threads find their finest roots.',
      es: 'Muchos árboles del bosque viven con hongos así. Los hilos encuentran sus raíces más finas.'
    },
    r_ne_4: {
      de: 'Der Pilz hüllt die Wurzelspitze in einen Mantel.',
      fr: 'Le champignon enveloppe la pointe de la racine d’un manteau.',
      it: 'Il fungo avvolge la punta della radice in un mantello.',
      en: 'The fungus wraps the root tip in a mantle.',
      es: 'El hongo envuelve la punta de la raíz en un manto.'
    },
    r_ne_5: {
      de: 'Zwischen den Rindenzellen breitet er sich als Netz aus. In die Zellen selbst dringt er nicht ein.',
      fr: 'Entre les cellules du cortex, il s’étend en réseau. Dans les cellules elles-mêmes, il n’entre pas.',
      it: 'Tra le cellule della corteccia si estende come una rete. Dentro le cellule non entra.',
      en: 'Between the cortex cells it spreads out as a net. It does not enter the cells themselves.',
      es: 'Entre las células de la corteza se extiende como una red. En las células mismas no entra.'
    },
    r_ne_6: {
      de: 'Hier wird getauscht: Der Pilz bringt Wasser und Mineralstoffe, vor allem Stickstoff und Phosphor.',
      fr: 'C’est ici que se fait l’échange : le champignon apporte de l’eau et des minéraux, surtout de l’azote et du phosphore.',
      it: 'Qui avviene lo scambio: il fungo porta acqua e minerali, soprattutto azoto e fosforo.',
      en: 'This is where they trade: the fungus brings water and minerals, above all nitrogen and phosphorus.',
      es: 'Aquí se hace el intercambio: el hongo aporta agua y minerales, sobre todo nitrógeno y fósforo.'
    },
    r_ne_7: {
      de: 'Der Baum gibt dafür Zucker aus seinen Blättern ab.',
      fr: 'En échange, l’arbre donne du sucre venu de ses feuilles.',
      it: 'In cambio l’albero cede zucchero prodotto nelle foglie.',
      en: 'In return the tree gives sugar from its leaves.',
      es: 'A cambio, el árbol entrega azúcar de sus hojas.'
    },
    r_ne_8: {
      de: 'Zum Vergleich ohne Pilz: Die Wurzel erreicht viel weniger Boden.',
      fr: 'Pour comparer, sans champignon : la racine atteint beaucoup moins de sol.',
      it: 'Per confronto, senza fungo: la radice raggiunge molto meno suolo.',
      en: 'For comparison, without the fungus: the root reaches far less soil.',
      es: 'Para comparar, sin hongo: la raíz alcanza mucho menos suelo.'
    },
    r_ne_9: {
      de: 'So reicht ein Baum weiter in den Boden, als seine Wurzeln allein es könnten.',
      fr: 'Ainsi, un arbre explore le sol plus loin que ses seules racines ne le pourraient.',
      it: 'Così un albero arriva più lontano nel suolo di quanto potrebbero le sole radici.',
      en: 'This way a tree reaches further into the soil than its roots alone ever could.',
      es: 'Así un árbol llega más lejos en el suelo de lo que podrían sus raíces solas.'
    }
  });
})();
