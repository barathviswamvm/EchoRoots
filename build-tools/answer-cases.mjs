// New text prompts for the first story in each edition. These labels are
// outside the server bundle. The production retriever never imports them.
// The integer labels the first (1) or second (2) sentence in that WAV.
export const probes = [
  [
    "hi",
    "Where did she learn to ride the साइकिल?",
    1,
    "साइकिल का colour क्या था?",
  ],
  [
    "en",
    "What did they share on the सीढ़ियाँ?",
    2,
    "What was the bakery का नाम?",
  ],
  ["ta", "அம்மா met whom at the beach?", 2, "அந்த bus number என்ன?"],
  ["te", "గాలిపటం ఏ colour లో ఉంది?", 2, "ఆ kite ఎంత ఖరీదు?"],
  ["kn", "Where did she go every day, ಅಮ್ಮ?", 1, "Library ಎಷ್ಟು ಗಂಟೆಗೆ ಮುಚ್ಚಿತು?"],
  ["ml", "Who came by വള്ളം?", 2, "What colour was the വള്ളം?"],
  ["mr", "तिने paper ची काय बनवली?", 1, "होडीचा colour कोणता होता?"],
  ["bn", "How many আম were in her bag?", 2, "ট্রেনের ticket কত ছিল?"],
  ["gu", "Where did she dance ગરબા?", 1, "એની બહેનનું name શું હતું?"],
  ["pa", "What did she carry to the ਖੇਤ?", 2, "What colour was her ਦੁਪੱਟਾ?"],
  ["or", "ମାଆ କେଉଁଠି run କରୁଥିଲେ?", 1, "ସାଙ୍ଗର name କଣ ଥିଲା?"],
];
