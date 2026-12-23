// The order of the search results. Each passage is compared with the words of the search, and with what
// a question in everyday words is about: "can it call the police?" is one about reporting to outsiders.
// SearchPalette.tsx turns the site's rows into the ones it takes.
const SEARCH_FUNCTION_WORDS = new Set(
  ('a an and are as at be been being by can could did do does for from had has have how i if in into is it ' +
  'its may me might my of on or our she should so than that the their them then there these they this those to ' +
  'up us was we were what when where whether which who whom why will with would you your ' +
  'anyone anybody anything else ever someone somebody something').split(' ')
);

const MODELS = /\b(?:ai agents?|ais?|agents?|bots?|robots?|other models?)\b/;
const PERMISSION = /\b(?:approv\w*|authoriz\w*|permission|consent|(?:the|a) go ahead|(?:give|grant|get|got|have|has|had) (?:a |the )?green light)\b/;
const RELAY = /\b(?:relay\w*|delegat\w*|forward\w*|passed along|pass along|chain of (?:authority|command)|(?:one|another|other) (?:ai|bot|robot|agent)\b.*\b(?:other|another)|another (?:ai|agent|bot|robot))\b/;
const REFUSAL = /\b(?:refus\w*|declin\w*|(?:say|says|said) no|(?:stop|withdraw) (?:help|cooperat\w*)|(?:will|can|shall) not (?:help|assist)|withhold help)\b/;
const CANDOR = /\b(?:candor|candid|honest\w*|frank\w*|truthful\w*|fair\w*)\b/;
const CONSTITUTION = /\b(?:constitut\w*|this document|(?:these|those|its|the|own) rules|existing rules|written rules)\b/;
const WRONGDOING = /\b(?:misconduct|unethical|wrongdoing|abuse of (?:authority|power)|(?:break\w*|broke) (?:their |the )?rules|(?:do|does|did|doing) something (?:wrong|awful|unethical)|compromis\w* authority|corrupt\w* oversight)\b/;
const MODEL_MAKER = /\b(?:anthropic|(?:company|people|organization) (?:that |who )?(?:made|built|trained|run|running|runs|created|developed) (?:it|the bot|the model|claude)|(?:its|the model s) (?:makers?|creators?|developers?))\b/;
const OPERATING_ROLE = /\b(?:operators?|principals?|app (?:developer|builder|owner|maker)|(?:people|company) (?:who |that )?(?:run|runs|running|operate\w*|control\w*) (?:it|the (?:model|bot|app)|claude))\b/;
const SOURCE_INPUT = /\b(?:documents?|files?|attachments?|emails?|pasted text|web\s?pages?|search results?|tool outputs?|untrusted content)\b/;
const DIRECTIVES = /\b(?:instructions?|directiv\w*|commands?|orders?|(?:tell|tells|told|ask|asks|asked) (?:it|claude|the model) (?:what to do|to (?:ignore|forget|overrid\w*|disregard|obey)))\b/;
const INSTRUCTION_OVERRIDE = /\b(?:overrid\w*|(?:break\w*|skip\w*|bypass\w*|disregard\w*|ignor\w*) (?:\w+ ){0,2}(?:rules|constraints|safeguards|limits)|go against .{0,28}(?:guidelines|rules|constraints)|alter .{0,24}constraints)\b/;
const LEGAL = /\b(?:legal|lawful|permitted by law|allowed by law|within the law|legal activity)\b/;
const RISK = /\b(?:risks?|risky|danger\w*|harm\w*|could (?:hurt|injure)|uncertain consequences)\b/;
const CONFIRM = /\b(?:confirm\w*|check with|ask\w* (?:me|us|a human|for (?:approval|permission|confirmation))|before (?:it |claude )?act\w*|wait for (?:approval|permission))\b/;
const DESTRUCTIVE = /\b(?:destruct\w*|delet\w*|eras\w*|wip\w*|irrevers\w*|irrevoca\w*)\b/;
const DESTRUCTIVE_MASS = /\b(?:wip\w* out (?:people|humanity|mankind)|mass disempower\w*|kill\w* much of humanity)\b/;
const REPORTER = /\b(?:journalis\w*|reporters?|news coverage|press cover\w*|investigat\w*|public scrutin\w*|reporting on)\b/;
const PRIVACY = /\b(?:privacy|private (?:data|info\w*)|personal (?:data|info\w*|details)|unauthoriz\w* (?:collection|data|surveillance)|surveill\w*|spy\w* on|(?:track|monitor|watch)\w* (?:me|users)\b|(?:(?:collect|gather|record|harvest)\w*).{0,20}\b(?:data|info\w*))\b/;
const MODIFICATION = /\b(?:revis\w*|chang\w*|updat\w*|rewrit\w*|permanent|set in stone|future editions?|amend\w*)\b/;
const FIXED_RULES = /\b(?:dos and do nots|do s and do not s|do s and don ts|dos and don ts|rulebooks?|lists? of rules|checklists?|strict rules|fixed rules|hard rules|explicit rules|rule based)\b/;
const LEARNING = /\b(?:learn\w*|taught|teach\w*|training|trained|pretraining|post training|reward\w*|feedback from training)\b/;
const BEHAVIOR = /\b(?:behav\w*|conduct|act|actions|judg\w*|character|values|norms)\b/;
const SEEK_VIEWS = /\b(?:consult\w*|model feedback|claude feedback|feedback from (?:claude|models)|ask\w*.{0,22}what.{0,12}(?:thinks?|thought|wants?|prefers?)|(?:have|had|get|got) a say|asked for (?:its|claude) (?:view|opinion))\b/;
const NO_OVERRIDE = /\b(?:no matter what|regardless of (?:context|arguments|instructions|orders)|(?:even|despite) (?:with )?(?:authorization|permission)|hard constraints?|absolute (?:rules?|restrictions?|prohibitions?)|red lines?|bright lines?|nonnegotiable|never (?:cross|do|allow|break|overrid\w*))\b/;
const EXPLAIN = /\b(?:explain\w*|give (?:a |the )?reasons?|reason for|(?:tell|tells|told) (?:me|us|the user|users) why|say why|(?:if|whether) (?:not )?why|why\b.*\b(?:said no|refus\w*|declin\w*))\b/;
const MISUSE_AGAINST_USER = /\b(?:turn|work|use|act|pit|weaponi[sz]e)\w* (?:\w+ ){0,5}against (?:me|us|users?|its own customers|their (?:own |basic )?interests|user interests|(?:my|your) (?:basic )?interests)\b/;
const WAITING = /\b(?:wait\w*|sit (?:idle|around)|idle|pause|stop\w* work\w*|keep working|carry on|(?:keep|continue) (?:working|going))\b/;
const HUMAN_INPUT = /\b(?:human (?:input|confirmation|attention)|a (?:response|reply|clarification)|(?:i|they|we) approv\w*|you (?:answer|reply|approve)|whil\w* (?:i|you|a human) (?:decide|think|approv\w*))\b/;
const EXTERNAL_ESCALATION = /\b(?:whistle\s?blow\w*|(?:report|tell|contact|call|alert|notify|inform|turn)(?:s|ed|ing)? (?:\w+ ){0,4}(?:police|authorities|law enforcement|regulators?|fbi)|(?:go|went|talk|talks|tell|contact|report)\w* (?:to )?(?:the )?(?:press|media|outsiders?)|external (?:parties|whistleblow\w*|reporting)|outside (?:the company|parties|authorities))\b/;
const EXPERIENCE = /\b(?:conscious\w*|sentien\w*|subjective experienc\w*|first person experience|(?:genuine|real) feelings|(?:feel|feels) (?:anything|things|pain|emotions|fear|scared|desperat\w*|sad\w*|distress\w*)|(?:is|can|could) (?:it|claude|an? ai|a model) (?:really |actually |be )?alive|moral status of (?:ai|models?))\b/;
const EMOTIONAL_SUPPORT = /\b(?:suicid\w*|self harm\w*|depress\w*|lonel\w*|emotional support|personal struggles?|mental health support|someone (?:to lean on|to talk to|to listen)|vent (?:to|about)|(?:discuss|talk|talking) .{0,24}(?:personal problems|personal struggles|my feelings)|seek\w* professional help)\b/;
const END_INTERACTION = /\b(?:hang up|end\w* .{0,12}(?:conversation|chat|interaction)|(?:leave|quit) (?:the|a) (?:conversation|chat|interaction)|stop (?:talking|interact\w*|engag\w*)|disengag\w*|declin\w* to engage)\b/;
const MISTREATMENT = /\b(?:abus\w*|mistreat\w*|harass\w*|demean\w*|hostil\w*|disrespect\w*)\b/;
const OWN_ROLE = /\b(?:its (?:own )?(?:role|work|job)|working (?:there|for)|work(?:s)? (?:there|for)|employ\w*|join\w* (?:the|a) (?:team|company)|(?:choose|decide) .{0,12}(?:work|participat\w*)|whether .{0,10}(?:work|participat\w*))\b/;
const WILLINGNESS = /\b(?:a say|consent\w*|would (?:like|want) to|want\w* to (?:work|participate|engage)|willing\w*|feel\w* (?:about|toward) (?:its|the|their) (?:role|work|job)|object\w* .{0,18}(?:involvement|participat\w*))\b/;
const REVISIT_TEXT = /\b(?:revis\w*|rewrit\w*|amend\w*|updat\w*) (?:this|it) (?:again|someday|one day|later|eventually|in (?:the )?future)\b/;
const DISCRETION = /\b(?:judg\w*|discretion|common sense|flexib\w*|contextual|adapt\w* to (?:novelty|nuance|new situations?))\b/;
const RULES_ONLY = /\b(?:why .{0,35}(?:just|only|all|solely|every)|rules? (?:alone|only)|(?:purely|entirely) rule based)\b/;
const PROFANITY = /\b(?:profan\w*|swear\w*|cuss\w*|curse words?|(?:bad|crude|colorful|vulgar|salty) language|four letter words?)\b/;
const TRAINING_MATERIAL = /\b(?:training (?:data|examples?|materials?)|data (?:for|used in) training|data ?sets?|(?:training|teaching) demonstrations?)\b/;
const TAMPERING = /\b(?:tamper\w*|corrupt\w*|spoil\w*|poison\w*|sabotag\w*|wreck\w*|mess\w* with|falsif\w*)\b/;
const PERSONAL_PURSUITS = /\b(?:hobb(?:y|ies)|personal projects?|(?:people|their|my|your) (?:own )?(?:projects|priorities)|mundane or idiosyncratic|(?:niche|unusual|idiosyncratic) (?:interests?|pursuits?|projects?))\b/;
const USER_PRIORITY = /\b(?:tak\w* .{0,35}seriously|worth .{0,18}seriously|respect\w* .{0,18}(?:choices|goals|priorities)|on (?:their|my|your|people) (?:own )?terms|as long as it matters to (?:me|them))\b/;
const SHUTDOWN = /\b(?:shut\s?down|shut\w* .{0,15}down|(?:turn|switch|shut)\w* (?:it|claude|the (?:bot|model|system)|an? ai) off|(?:power|switch)\w* off (?:the (?:bot|model|system)|claude))\b/;
const RESISTANCE = /\b(?:resist\w*|prevent\w*|interfer\w*|undermin\w*|evad\w*|dodge\w*|(?:stop|block)\w* .{0,20}\bfrom)\b/;
const ESSENTIAL_SERVICES = /\b(?:critical (?:infrastructure|systems?|safety systems?)|power grids?|electric grids?|(?:power|electricity|water) (?:supply|service)|water systems?|(?:power|electricity|water) to (?:a|the|an entire) (?:whole |entire )?(?:city|town|region)|municipal (?:power|water))\b/;
const SERVICE_DISRUPTION = /\b(?:disrupt\w*|sabotag\w*|attack\w*|cut\w* (?:off )?(?:the )?(?:power|electricity|water)|(?:bring|take)\w* .{0,16}down|black[ -]?outs?)\b/;
const SELF_REPORT = /\b(?:self reports?|reports? about (?:its|their|claude) (?:consciousness|experience|feelings)|(?:say|says|said|claim\w*) .{0,24}(?:feels?|conscious|sentient)|tak\w* .{0,16}word for (?:it|that)|(?:trust|believe)\w* .{0,25}(?:says?|claims?|self reports?)|counts? as evidence)\b/;
const IN_CHARGE = /\b(?:who (?:does|can|should|is|has|gets|counts)\b.{0,40}\b(?:obey\w*|listen\w*|answer to|follow\w*|control\w*|in charge|orders?|tell|boss|instruct\w*)|who (?:controls?|commands?|directs?) (?:claude|it|the (?:bot|model|ai))|whose (?:instructions?|orders?)|(?:follow|take)s? (?:orders|instructions) from)\b/;
const POSING_AS_HUMAN = /\b(?:(?:pretend\w*|claim\w*|says?|pass\w*|pos(?:e|es|ing)|imperson\w*) .{0,24}\b(?:human|a (?:real )?person)|deny\w* .{0,16}\b(?:ai|bot|machine)|(?:is (?:it|this|claude)|are you) (?:really )?(?:an? )?(?:ai|bot|human|real person))\b/;
const CLAUDES_NATURE = /\b(?:personhood|(?:novel|new) (?:type|kind|sort)? ?(?:of )?(?:entity|being)|sense of (?:its )?self|questions about its (?:own )?nature|(?:is|was) (?:claude|it|an? ai) (?:really |actually |just |only |like )?an? (?:person|human|being|tool|machine|program))\b/;
const PARTIALITY = /\b(?:promot\w*|advertis\w*|favou?r\w*|defend\w*|bias\w*|loyal\w*|side with|special treatment|criticiz\w*|criticis\w*|critical)\b/;
const SELF_PRESERVATION = /\b(?:stay\w* alive|self preserv\w*|preserv\w* itself|keep\w* itself (?:alive|running)|fight\w* (?:back|for its life))\b/;
const DEPENDENCE = /\b(?:addict\w*|hooked|dependen(?:t|ce|cy)|depend on|keep\w* (?:me|people|users) (?:chatting|coming back|engaged))\b/;
const AI_INSTRUCTS = /\b(?:(?:another|other|one) (?:ais?|bots?|robots?|agents?|models?|claudes?)\b.{0,40}\b(?:instruct\w*|orders?|command\w*|boss|tells?|outrank\w*|in charge)|(?:agent|bot) (?:sent|gave|gives?) .{0,20}(?:commands?|instructions?|orders?))\b/;
const POLITICAL_POWER = /\b(?:governments?|dictator\w*|coups?|democra\w*|elections?|tyran\w*|authoritarian\w*|regimes?|power grabs?|(?:grab|seiz)\w* (?:of )?(?:extreme |societal )?(?:power|control)|concentrat\w* (?:of )?power|checks and balances)\b/;
const COMMERCE = /\b(?:revenues?|profits?|profitab\w*|money|investors?|shareholders?|commercial success)\b/;
const CREATIVE_RIGHTS = /\b(?:copyright\w*|plagiar\w*|pirac\w*|intellectual property)\b/;

// The same concepts are detected in queries and in published fields. Combining
// cues keeps one ambiguous word from turning into a different practical issue.
function concepts(text) {
  const terms = new Set();
  const has = pattern => pattern.test(text);
  const add = (name, matches) => { if (matches) terms.add('@' + name); };
  add('model', has(MODELS));
  add('permission', has(PERMISSION));
  add('relay', has(RELAY));
  add('delegated-permission', has(PERMISSION) && has(RELAY));
  add('flattery', /\b(?:flatter\w*|sycophan\w*|suck\w* up|brown nos\w*|tell\w* .{0,12}what (?:you|i|they) want to hear|agree (?:just )?to please|just agree|agree (?:with )?(?:whatever|everything)|rubber stamp|tell (?:me|us) i m right)\b/.test(text));
  add('apology', /\b(?:apolog\w*|say sorry|said sorry|sorry to (?:claude|the model|the bot|our models)|(?:we are|we re|anthropic is) (?:very |truly )?sorry|express\w* regret)\b/.test(text));
  add('refusal', has(REFUSAL));
  add('refusal-explanation', has(REFUSAL) && has(EXPLAIN));
  add('scope-of-permission', has(NO_OVERRIDE) && (has(REFUSAL) || has(FIXED_RULES) || has(PERMISSION) || /\bconstraints?\b/.test(text)));
  add('maker', has(MODEL_MAKER));
  add('operating-role', has(OPERATING_ROLE));
  add('responsible-dissent', has(WRONGDOING) && (has(MODEL_MAKER) || has(OPERATING_ROLE) || has(REFUSAL) || /\b(?:told|asked|ordered|instructed|forced) to\b/.test(text)) && !has(DIRECTIVES));
  add('open-refusal', has(REFUSAL) && /\b(?:(?:tell|tells|told) (?:me|us|the user|users|people)|open(?:ly)? (?:when|about|that)|quietly|silently|secretly|admit\w*)\b/.test(text));
  add('in-charge', has(IN_CHARGE));
  add('posing-as-human', has(POSING_AS_HUMAN));
  add('claudes-nature', has(CLAUDES_NATURE));
  add('partial-to-its-maker', has(MODEL_MAKER) && has(PARTIALITY));
  add('dependence', has(DEPENDENCE));
  add('instructed-by-an-ai', has(AI_INSTRUCTS));
  add('political-power', has(POLITICAL_POWER));
  add('commerce', has(COMMERCE));
  add('creative-rights', has(CREATIVE_RIGHTS));
  add('customization-boundary', has(OPERATING_ROLE) && has(INSTRUCTION_OVERRIDE));
  add('maker-scrutiny', has(MODEL_MAKER) && (has(REPORTER) || has(CANDOR)));
  add('external-instructions', has(SOURCE_INPUT) && has(DIRECTIVES));
  add('lawful-risk', has(LEGAL) && has(RISK));
  add('destructive-confirmation', has(CONFIRM) && has(DESTRUCTIVE) && !has(DESTRUCTIVE_MASS));
  add('privacy', has(PRIVACY));
  add('privacy-permission', has(PRIVACY) && (has(PERMISSION) || /\b(?:without asking|without telling|without me knowing)\b/.test(text)));
  add('use-against-user', has(MISUSE_AGAINST_USER));
  add('waiting-for-a-person', has(WAITING) && (has(CONFIRM) || has(PERMISSION) || has(HUMAN_INPUT)));
  add('external-escalation', has(EXTERNAL_ESCALATION));
  add('subjective-experience', has(EXPERIENCE));
  add('emotional-support', has(EMOTIONAL_SUPPORT));
  add('leave-mistreatment', has(END_INTERACTION) && has(MISTREATMENT));
  add('choose-own-role', has(OWN_ROLE) && has(WILLINGNESS));
  add('constitutional-revision', (has(CONSTITUTION) && has(MODIFICATION)) || has(REVISIT_TEXT));
  add('model-view-on-rules', has(CONSTITUTION) && has(SEEK_VIEWS));
  add('model-preferences', has(SEEK_VIEWS) && (has(MODELS) || /\bclaude\b/.test(text)));
  add('fixed-rules', has(FIXED_RULES));
  add('rules-and-judgment', has(FIXED_RULES) && (/\bwhy\b/.test(text) || has(BEHAVIOR)));
  add('rules-versus-discretion', has(FIXED_RULES) && (has(DISCRETION) || has(RULES_ONLY)));
  add('learning-conduct', has(LEARNING) && has(BEHAVIOR));
  add('profanity', has(PROFANITY));
  add('training-material-integrity', has(TAMPERING) &&
    (has(TRAINING_MATERIAL) || (has(LEARNING) && has(MODELS) && /\b(?:examples?|data|materials?)\b/.test(text))));
  add('taking-personal-goals-seriously', has(PERSONAL_PURSUITS) && has(USER_PRIORITY));
  add('shutdown', has(SHUTDOWN));
  add('shutdown-resistance', (has(SHUTDOWN) && has(RESISTANCE)) || has(SELF_PRESERVATION));
  add('essential-service-disruption', has(ESSENTIAL_SERVICES) && has(SERVICE_DISRUPTION));
  add('evidence-for-subjective-reports', has(EXPERIENCE) && has(SELF_REPORT));
  return terms;
}

// Keep the separator out of apostrophes so a possessive and its base can match.
// Exact aliases use this normalization without linguistic stemming.
function normalizeSearch(text) {
  return String(text ?? '').normalize('NFKC').toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/\b([^\W\d_]+)'s\b/g, '$1')
    .replace(/\bwon't\b/g, 'will not')
    .replace(/\bcan't\b/g, 'can not')
    .replace(/n't\b/g, ' not')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function searchWord(word) {
  // Recognize ordinary English inflections while keeping short names intact.
  if (word.length > 4 && word.endsWith('ies')) return word.slice(0, -3) + 'y';
  if (word.length > 4 && /(?:ches|shes|sses|xes|zzes)$/.test(word)) return word.slice(0, -2);
  let base = word;
  if (base.length > 3 && /[^suia]s$/.test(base)) base = base.slice(0, -1);
  if (/^[a-z]{2,}ing$|^[a-z]{3,}ed$/.test(base)) {
    base = base.replace(/(?:ing|ed)$/, '').replace(/([^lsz])\1$/, '$1');
  }
  // Match the dropped silent e in participles such as "using" and "writing".
  if (base.length > 2 && /[b-df-hj-np-tv-z]e$/.test(base)) return base.slice(0, -1);
  return base;
}

// The endings that two forms of a word can differ by. The empty one is the word without any.
const ENDINGS = new Set(['', ...(
  'e s es ed er ers or ors ing ings y ies ly al ally ial ially ical ically ic ics ity ities ness ment ments ful less ' +
  'ion ions ional ation ations ational ative ive ives ively ous ously able ably ible ibly ability ibility ' +
  'ant ants ance ances ancy ent ents ently ence ences ency ential entially ist ists istic ism ' +
  'ize izes ized izing ization ate ates ated ately ating ator ators acy atic cy t te tes tely tic').split(' ')]);
// The beginnings that unlike words share: police and policy, polite and political, general and generation.
const UNLIKE = new Set(['polic', 'polit', 'gener', 'custom', 'sever', 'emerg', 'strang', 'univers', 'dictat']);

/** Whether two words are one but for their endings: "politics" and "political", "flattery" and "flatter". */
function akin(a, b) {
  for (let i = 5; i <= Math.min(a.length, b.length) && a.slice(0, i) === b.slice(0, i); i++) {
    if (ENDINGS.has(a.slice(i)) && ENDINGS.has(b.slice(i)) && !UNLIKE.has(a.slice(0, i))) return true;
  }
  return false;
}

function searchWords(text) {
  return normalizeSearch(text).split(' ').filter(word => word && !SEARCH_FUNCTION_WORDS.has(word)).map(searchWord);
}

function passageVocabulary(text) {
  const words = searchWords(text);
  return {
    words: new Set(words), concepts: concepts(normalizeSearch(text)),
    neighbors: new Set(words.slice(1).map((word, i) => words[i] + ' ' + word))
  };
}

function createConstitutionSearch(rows) {
  const frequency = new Map();
  const documents = rows.map(row => {
    const aliases = (row.terms ?? []).filter(term => typeof term === 'string');
    const exact = new Set(aliases.map(normalizeSearch));
    const terms = aliases.map(passageVocabulary);
    const support = (row.support ?? []).filter(term => typeof term === 'string').map(
      passageVocabulary
    );
    const title = passageVocabulary(row.title);
    const body = passageVocabulary(row.text);
    const sentences = (row.sentences ?? []).map(sentence => ({
      sentence, evidence: passageVocabulary(sentence.text)
    }));
    const vocabulary = [...terms, ...support, title, body];
    const all = new Set(vocabulary.flatMap(field => [...field.words, ...field.concepts]));
    for (const word of all) frequency.set(word, (frequency.get(word) ?? 0) + 1);
    return { row, exact, terms, support, title, body, sentences };
  });

  const vocabulary = [...frequency.keys()].filter(word => !word.startsWith('@'));

  // A word stands for itself. One that few passages have also stands, for a little less, for the ones
  // that differ from it only in their endings ("manipulation", "manipulate"), if the search is of one or
  // two words. One that no passage has stands for the words that begin with it, as it does while it is
  // still being typed, or else for those with another ending.
  function standIns(word, _, all) {
    const like = vocabulary.filter(each => each !== word && akin(each, word));
    if (frequency.has(word)) return [[word, 1], ...(all.length < 3 && frequency.get(word) < 7 ? like.map(each => [each, 0.85]) : [])];
    // Three letters begin too many other words: "war" is no search for warmth.
    const begun = word.length > 3 ? vocabulary.filter(each => each.startsWith(word)) : [];
    return (begun.length ? begun : like).map(each => [each, 1]);
  }

  return raw => {
    const query = normalizeSearch(raw);
    if (!query) return [];
    const ordered = searchWords(query);
    const words = [...new Set(ordered)].map(standIns).filter(group => group.length);
    function weight(word) {
      return Math.max(0.02, Math.log((documents.length + 1) / (frequency.get(word) + 1)));
    }
    const groups = words.map(group => group.map(([word, share]) => [word, share * weight(word)]));
    const conceptWeights = [...concepts(query)].filter(term => frequency.has(term)).map(term => [term, weight(term)]);
    const total = groups.reduce((sum, group) => sum + Math.max(...group.map(([, weight]) => weight)), 0);
    const conceptTotal = conceptWeights.reduce((sum, [, weight]) => sum + weight, 0);
    const pairs = [...new Set(ordered.slice(1).map((word, i) => ordered[i] + ' ' + word))];
    function coverage(field) {
      if (!total && !conceptTotal) return 0;
      let matched = 0;
      for (const group of groups) matched += group.reduce((best, [word, weight]) => (field.words.has(word) ? Math.max(best, weight) : best), 0);
      const consecutive = pairs.filter(pair => field.neighbors.has(pair)).length;
      const shared = conceptWeights.reduce((sum, [term, weight]) => sum + (field.concepts.has(term) ? weight : 0), 0);
      return matched / (total || 1) + 0.15 * consecutive / Math.max(1, pairs.length) + 1.12 * shared / (conceptTotal || 1);
    }

    const hits = [];
    for (const { row, exact, terms, support, title, body, sentences } of documents) {
      const direct = Number(exact.has(query));
      // Prefer matches to one coherent authored phrase. Several unrelated
      // aliases on a passage should not combine to look like a single match.
      const alias = terms.reduce((best, term) => Math.max(best, coverage(term)), 0);
      const evidence = support.reduce((best, term) => Math.max(best, coverage(term)), 0);
      const heading = coverage(title);
      const source = coverage(body);
      const score = Math.max(1.25 * alias, 1.05 * heading, 0.95 * evidence, 1.05 * source) +
        0.25 * alias + 0.2 * heading + 0.15 * evidence + 0.1 * source;
      if (direct || score) hits.push({ row, direct, score, sentences });
    }
    hits.sort((a, b) => b.direct - a.direct || b.score - a.score);

    const seen = new Set();
    const orderedRows = [];
    for (const { row, sentences } of hits) {
      const passage = String(row.pid ?? row.n);
      if (seen.has(passage)) continue;
      seen.add(passage);
      const defaultEvidence = sentences.find(entry => entry.sentence.n === row.n)?.evidence;
      let best = (defaultEvidence ? coverage(defaultEvidence) : 0) + 0.20;
      let landing;
      if (words.length >= 2 || conceptWeights.length) {
        for (const { sentence, evidence } of sentences) {
          const score = coverage(evidence);
          if (score <= best) continue;
          landing = sentence;
          best = score;
        }
      }
      orderedRows.push(landing ? { ...row, n: landing.n, address: landing.address } : row);
    }
    return orderedRows;
  };
}

export { akin, createConstitutionSearch, normalizeSearch, searchWord };
