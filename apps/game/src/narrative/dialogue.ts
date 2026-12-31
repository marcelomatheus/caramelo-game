/** Original short captions for contextual mission feedback; no audio dependencies. */
export const missionDialogue: Readonly<Record<string, readonly {speaker: string; text: string}[]>> = {
  'ch01.wake': [{speaker:'Dona Lourdes',text:'Bom dia, Santa Aurora!'}],
  'ch01.chase': [{speaker:'Júnior',text:'Ô Caramelo! Outra vez, rapaz?'}],
  'ch01.bread': [{speaker:'Dona Lourdes',text:'Eu tava de olho nesse pão, hein!'}],
  'ch01.territory': [{speaker:'Dona Lourdes',text:'Cada um no seu canto!'}],
  'ch01.scent': [{speaker:'Miguel',text:'Ué, cadê minha bola?'}],
  'ch02.meet': [
    {speaker:'Miguel',text:'Ei! Foi você que achou?'},
    {speaker:'Miguel',text:'Tô guardando metade pra mim, tá?'},
    {speaker:'Miguel',text:'Você vem sempre aqui?'},
  ],
  'ch02.scarf': [{speaker:'Miguel',text:'Amanhã eu volto, tá? Não vai embora.'}],
  'ch03.shelter': [{speaker:'Dona Lourdes',text:'Caramelo! Pra baixo do toldo, depressa!'}],
  'ch03.missing': [{speaker:'Dona Lourdes',text:'O menino foi pra um lugar seguro.'}],
  'ch04.market': [{speaker:'Feirante',text:'Esse pano azul… ele foi pela rua do campo!'}],
  'ch05.rider': [{speaker:'Júnior',text:'Vem. Hoje eu não vou correr de você.'}],
  'ch05.reunion': [{speaker:'Miguel',text:'Caramelo! Você veio mesmo.'}],
  'epilogue.home': [{speaker:'Miguel',text:'Volta pro almoço, seu maluco!'}],
};
