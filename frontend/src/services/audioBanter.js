/**
 * Krikbuzz Live – Natural Two-Person Commentary Dialogue & Voice Selection
 * C1 = Rohan (Male, energetic & fast)
 * C2 = Meera (Female, calm, witty & expressive)
 * Supports English ('en') and Tamil ('ta').
 */

import { buildDeliveryPlan } from './speechDeliveryEngine.js';

const ENGLISH_DIALOGUES = {
  DOT: [
    ["Another dot ball! The scoreboard hasn't moved an inch!", "I think even the scoreboard is getting bored now!"],
    ["The batter watched that one very carefully!", "Yes, almost like he was watching a movie!"],
    ["No run again! The bowler is having a wonderful time!", "And the batter is wondering where the runs went!"],
    ["That ball was defended beautifully!", "Beautiful defence, but the scoreboard wants some action!"],
    ["The ball came, the bat moved, but the runs didn't!", "A complete meeting without any result!"],
    ["Another quiet delivery!", "At this rate, the bowler will finish the over before the batter finishes his plan!"],
  ],
  SINGLE: [
    ["Just one run!", "Small steps! Even a mountain starts with one step!"],
    ["A quick single!", "These two are communicating better than most phone networks!"],
    ["They've taken one!", "At least the scoreboard has finally received a notification!"],
    ["Easy running between the wickets!", "No gym needed today!"],
    ["Smartly placed and a single collected!", "Not every delivery needs a grand celebration!"],
    ["One more run added!", "Slowly building the account, like a savings plan!"],
  ],
  TWO: [
    ["Two runs! Excellent running!", "The fitness test is going very well today!"],
    ["They came back for the second!", "The first run wasn't enough for them!"],
    ["Good placement and two runs collected!", "The fielders need to start running too!"],
    ["That was a tight second run!", "A little more excitement than the ticket price!"],
    ["Two more added to the total!", "The scoreboard is finally smiling!"],
    ["They ran like the bus was about to leave!", "And luckily, both passengers reached safely!"],
  ],
  THREE: [
    ["Three runs! That's some serious running!", "Someone should give them a medal for fitness!"],
    ["They've decided to take the third!", "The fielders are definitely not enjoying this!"],
    ["What a run between the wickets!", "Even the bowler looks tired watching them!"],
    ["Three runs added to the total!", "That's teamwork with a little extra cardio!"],
    ["They ran all the way back!", "Someone please check if they have enough energy left!"],
    ["A brilliant three!", "The ball travelled less than the batters today!"],
  ],
  FOUR: [
    ["That's a beautiful boundary!", "The bowler just sent a delivery and received a complaint!"],
    ["Straight to the fence!", "The fielder was just there to watch the show!"],
    ["What a shot! Four more!", "The batter has found the shortcut to the boundary!"],
    ["The ball races away!", "No need for a taxi. That ball has its own transport!"],
    ["Perfect timing! That's four!", "The bat did the talking, and the bowler got the message!"],
    ["Another boundary for the batting side!", "The boundary rope is getting more attention than the fielders!"],
  ],
  SIX: [
    ["That's massive! Straight into the stands!", "Someone in the crowd just got a free souvenir!"],
    ["What a hit! Six runs!", "The ball has officially left the stadium's comfort zone!"],
    ["Up in the air and gone!", "The fielder didn't even get a chance to introduce himself!"],
    ["That was pure power!", "The bowler might need a moment to process that!"],
    ["Another maximum! The crowd is loving it!", "The ball is travelling more than the players today!"],
    ["What a monster hit!", "The scoreboard just received a very expensive delivery!"],
  ],
  WIDE: [
    ["That's wide! The ball has missed everything!", "Even the batter didn't need to move!"],
    ["Too far outside!", "The bowler is delivering to a different postcode!"],
    ["Extra run for the batting team!", "A little gift without even swinging the bat!"],
    ["That's another wide!", "The bowler needs to bring that ball back to the pitch!"],
    ["Way outside the line!", "The batter is safe, the umpire is busy, and the scoreboard is happy!"],
    ["Wide called!", "The ball went sightseeing before reaching the keeper!"],
  ],
  NO_BALL: [
    ["No ball! That's an extra gift!", "The batter didn't even ask for it!"],
    ["The umpire has spotted it!", "The bowler has some explaining to do!"],
    ["Free hit coming up!", "The batter just got an unexpected bonus!"],
    ["That's an expensive mistake!", "One wrong step and the scoreboard gets a reward!"],
    ["No ball called!", "The bowler needs to keep those feet under control!"],
    ["Another extra for the batting team!", "The bowler is being a little too generous today!"],
  ],
  WICKET: [
    ["Gone! The stumps are dancing!", "The batter's innings has officially checked out!"],
    ["What a breakthrough!", "The bowler has finally got the answer!"],
    ["That's a big wicket!", "The dressing room just got a little busier!"],
    ["The batter has to walk back!", "And the next batter has probably started warming up already!"],
    ["What a delivery! Wicket!", "The bowler is celebrating, and the batter is reviewing life choices!"],
    ["Another wicket down!", "This match is getting more interesting by the minute!"],
  ],
  REVIEW: [
    ["Hold on! They're going upstairs for a review!", "Wait a second... every heart in the stadium just paused!"],
  ],
  CLOSE_FINISH: [
    ["Down to the wire now! Every single ball counts!", "Take a deep breath... this finish is going to be electric!"],
  ],
  CALM: [
    ["A calm moment out in the middle.", "Good cricket. Both sides are patiently planning the next move."],
  ],
  INNINGS_BREAK: [
    ["First innings done! {batTeam} posted {runs}/{wickets} in {overs} overs!", "Target set: {target} runs! {bowlTeam} have a real chase coming up!"],
    ["That wraps up the first innings at {runs} for {wickets}!", "Now let's see if {bowlTeam} can hunt down {target} runs!"],
  ],
  MATCH_WIN: [
    ["What a victory! {winner} win the match! Pure celebration out there!", "Tough luck for {loser}. They fought hard, and cricket always delivers drama!"],
    ["Game over! {winner} take the trophy today! What a performance!", "{loser} gave it their best shot, now it's time to regroup and bounce back!"],
  ],
  LAST_OVER: [
    ["Final over! Only {runsNeeded} runs needed from {ballsRemaining} balls!", "Hold your breath! One over left — heroes are made right here!"],
    ["Last over drama! {runsNeeded} needed off {ballsRemaining}!", "No room for mistakes now — every single ball is pure gold!"],
  ],
  TWO_OVERS_LEFT: [
    ["Only 2 overs left! {runsNeeded} runs needed from {ballsRemaining} balls!", "This is where cool heads win matches! What a finish coming up!"],
    ["Just two overs remaining! {batTeam} need {runsNeeded} more!", "Tension is rising fast in the stadium!"],
  ],
  POWERPLAY_END: [
    ["Powerplay complete! First six overs done at {runs}/{wickets}!", "Now the field spreads out — time for smart batting and clever bowling!"],
  ],
  CHASE_UPDATE: [
    ["{batTeam} need {runsNeeded} runs from {ballsRemaining} balls to win!", "Required rate is {rrr}. Every single delivery matters now!"],
  ],
};

const TAMIL_DIALOGUES = {
  DOT: [
    ["மீண்டும் ஒரு Dot Ball! Scoreboard அப்படியே நிக்குது!", "அதுக்கே இப்போ என்ன பண்றதுனு தெரியாம இருக்கு!"],
    ["Ball வந்துச்சு, பார்த்தாரு, விட்டாரு!", "ரன் மட்டும் எடுக்க மறந்துட்டாரு போல!"],
    ["மீண்டும் ரன் இல்லை! Bowler செம happy!", "Batsman மட்டும் ஏதோ யோசனையில இருக்காரு!"],
    ["என்ன ஒரு defence!", "Defence நல்லாதான் இருக்கு, ஆனா scoreboard-க்கும் கொஞ்சம் கவனம் கொடுங்கப்பா!"],
    ["Ball-ஐ நல்லா தடுத்துட்டாரு!", "ஆனா ரன்னை மட்டும் தடுக்காம எடுத்திருக்கலாம்!"],
    ["மீண்டும் ஒரு அமைதியான பந்து!", "இன்னும் கொஞ்சம் இப்படியே போனா Bowler-க்கே சலிப்பு வந்துடும்!"],
  ],
  SINGLE: [
    ["ஒரு ரன் எடுத்தாச்சு!", "பரவாயில்ல, ஆரம்பிச்சிட்டாங்க! அதுவே பெரிய விஷயம்!"],
    ["வேகமா ஓடி ஒரு ரன் எடுத்துட்டாங்க!", "இவங்க ரெண்டு பேருக்கும் communication நல்லா இருக்கு!"],
    ["Scoreboard-ல ஒரு ரன் ஏறிடுச்சு!", "ஒருவழியா அதுக்கு வேலை கொடுத்துட்டாங்க!"],
    ["நல்லா ஓடி ஒரு ரன் எடுத்தாங்க!", "இன்னைக்கு gym போக வேண்டிய அவசியமே இல்லை!"],
    ["சாமர்த்தியமா ஒரு ரன் எடுத்தாச்சு!", "எல்லா ball-க்கும் Six அடிக்கணும்னு அவசியம் இல்லையே!"],
    ["இன்னொரு ரன் கணக்குல சேர்ந்தாச்சு!", "கொஞ்சம் கொஞ்சமா சேமிக்கிறாங்க!"],
  ],
  TWO: [
    ["ரெண்டு ரன் எடுத்துட்டாங்க!", "இன்னைக்கு நல்லா ஓடுறாங்க போல!"],
    ["முதல் ரன் மட்டும் போதல, திரும்பவும் ஓடிட்டாங்க!", "Fitness test-ல நல்ல marks வாங்குவாங்க போல!"],
    ["நல்லா இடம் பார்த்து அடிச்சிருக்காரு!", "Fielders-க்கு இப்போ கொஞ்சம் வேலை அதிகம்!"],
    ["இரண்டாவது ரன் கொஞ்சம் Risk தான்!", "ஆனா அதிர்ஷ்டம் இவங்க பக்கம் இருந்துச்சு!"],
    ["இன்னும் ரெண்டு ரன் சேர்ந்தாச்சு!", "Scoreboard இப்போதான் கொஞ்சம் சந்தோஷமா இருக்கு!"],
    ["என்ன வேகம்! ரெண்டு பேரும் ஓடிட்டாங்க!", "Bus விட்டுப் போயிடும்னு நினைச்சாங்களோ!"],
  ],
  THREE: [
    ["மூணு ரன் எடுத்துட்டாங்க! என்ன வேகம்!", "இவங்களுக்கு தனியா ஒரு running போட்டி வைக்கலாம்!"],
    ["மூணாவது ரன்னுக்கும் ஓடிட்டாங்க!", "Fielders-க்கு இன்னைக்கு ஓய்வே கிடையாது போல!"],
    ["என்ன ஒரு ஓட்டம்!", "இவங்க ஓடுறதைப் பார்த்து Bowler-க்கே மூச்சு வாங்குது!"],
    ["மூணு ரன் Scoreboard-ல சேர்ந்தாச்சு!", "Teamwork-னு சொன்னா இதுதான்!"],
    ["மூணு ரன்னும் எடுத்துட்டாங்க!", "இப்போ கொஞ்சம் தண்ணி குடிக்க சொல்லுங்கப்பா!"],
    ["அருமையான மூணு ரன்!", "Ball-ஐ விட Batsman தான் அதிக தூரம் போயிருக்காரு!"],
  ],
  FOUR: [
    ["அடேங்கப்பா! நேரா Boundary-க்கு போயிடுச்சு!", "Bowler பந்து போட்டாரு, Batter பதிலடி கொடுத்துட்டாரு!"],
    ["என்ன ஒரு Shot! நாலு ரன்!", "Fielder அங்க நின்னது வேடிக்கை பார்க்கத்தான்னு நினைக்கிறேன்!"],
    ["Ball வேகமா Boundary-க்கு போகுது!", "யாரும் தடுக்க முடியல! அதுக்கு அவசரம் அதிகம் போல!"],
    ["அருமையான Timing!", "Bowler-க்கு இப்போ என்ன பதில் சொல்றதுனே தெரியாது!"],
    ["மீண்டும் ஒரு Boundary!", "Boundary line-க்கு இன்னைக்கு நல்ல வேலை இருக்கு!"],
    ["பேட்டிலிருந்து வந்தது ஒரு சூப்பர் Shot!", "Bowler மனசுக்குள்ள மட்டும் இப்போ நிறைய கேள்விகள்!"],
  ],
  SIX: [
    ["அடிச்சாரு பாருங்க! நேரா Six!", "Ball மைதானத்தை விட்டே வெளியே போயிடுச்சு!"],
    ["என்ன ஒரு அடி! வானத்துல பறக்குது!", "அந்த Ball-ஐ திரும்பக் கொண்டுவர ஆள் தேவைப்படுவாங்க போல!"],
    ["மீண்டும் ஒரு Six! ரசிகர்கள் குஷி!", "Bowler மட்டும் இப்போ கொஞ்சம் அமைதியா இருக்காரு!"],
    ["பேட்டிலிருந்து வந்தது ஒரு பெரிய அடி!", "Ball எங்க போச்சுனு தேடுறதுக்குள்ள Scoreboard-ல ஆறு ஏறிடுச்சு!"],
    ["அடடா! இன்னொரு Maximum!", "இன்னைக்கு Boundary மட்டும் இல்ல, Stadium கூரையும் பாதுகாப்பா இருக்கணும்!"],
    ["Ball மேலே போச்சு, நேரா வெளியே போச்சு!", "இது Cricket shot இல்ல, ஒரு சின்ன rocket launch!"],
  ],
  WIDE: [
    ["அடடா! Wide கொடுத்துட்டாரு!", "Batsman அடிக்கக்கூட வேண்டாம், ரன் வந்துடுச்சு!"],
    ["Ball ரொம்ப வெளியே போயிடுச்சு!", "Batsman-ஐ விட Ball தான் அதிக தூரம் போயிருக்கு!"],
    ["இலவசமா ஒரு ரன் கிடைச்சாச்சு!", "Bat-ஐ தொடாமலேயே Scoreboard-க்கு வேலை கிடைச்சிடுச்சு!"],
    ["மீண்டும் ஒரு Wide!", "Bowler கொஞ்சம் Target-ஐ சரியா வைக்கணும் போல!"],
    ["Umpire கை தூக்கிட்டாரு! Wide!", "Batsman சும்மா நின்னாரு, ரன் மட்டும் வந்துடுச்சு!"],
    ["இந்த Ball எங்க போகுதுனே தெரியல!", "Cricket விளையாட வந்தது, சுற்றிப் பார்க்க இல்ல பாஸ்!"],
  ],
  NO_BALL: [
    ["No Ball! Extra ரன் கிடைச்சாச்சு!", "Batsman கேட்காமலேயே பரிசு கொடுத்துட்டாரு!"],
    ["Umpire கை தூக்கிட்டாரு! No Ball!", "Bowler-க்கு இன்னைக்கு கொஞ்சம் கஷ்டமான நாள் போல!"],
    ["Free Hit வரப்போகுது!", "Batsman முகத்துல இப்பவே சந்தோஷம் தெரியுது!"],
    ["ஒரு சின்ன தவறு, ஒரு extra ரன்!", "இந்த மாதிரி gift எல்லாம் அடிக்கடி கிடைக்காது!"],
    ["மீண்டும் No Ball!", "Bowler கொஞ்சம் Line-ஐயும் பார்த்து போடணும்!"],
    ["Bat தொடாமலேயே ரன் வந்துடுச்சு!", "இன்னைக்கு Bowler ரொம்ப நல்ல மனசோட இருக்காரு போல!"],
  ],
  WICKET: [
    ["அடடா! Wicket போயிடுச்சு!", "ஒருத்தர் வெளியே போறாரு, இன்னொருத்தர் உள்ளே வரப்போறாரு!"],
    ["என்ன ஒரு பந்து! நேரா Stumps-ஐ தாக்கிடுச்சு!", "Bowler-க்கு இன்னைக்கு நல்ல செய்தி!"],
    ["முக்கியமான Wicket விழுந்துடுச்சு!", "Dressing room-ல இப்போ கொஞ்சம் அமைதி நிலவும்!"],
    ["Batsman நடையைக் கட்டிட்டாரு!", "அடுத்த Batsman மட்டும் இப்போ கொஞ்சம் பதட்டத்துல இருப்பாரு!"],
    ["Bowler கொண்டாட்டத்தை ஆரம்பிச்சிட்டாரு!", "Batsman மட்டும் இந்த Ball-ஐ மறக்க மாட்டாரு போல!"],
    ["மீண்டும் ஒரு Wicket! Match சூடுபிடிக்குது!", "இப்போதான் உண்மையான ஆட்டம் ஆரம்பிக்குது!"],
  ],
  REVIEW: [
    ["ஒரு நிமிஷம்! Review போயிருக்காங்க!", "Stadium முழுக்க இப்போ அமைதியா மூச்சு பிடிச்சு பாக்குறாங்க!"],
  ],
  CLOSE_FINISH: [
    ["ஆட்டம் ரொம்ப நெருக்கமா போயிடுச்சு! ஒவ்வொரு பாலும் முக்கியம்!", "கொஞ்சம் அமைதியா இருங்க... இந்த முடிவு செம பரபரப்பா இருக்கப்போகுது!"],
  ],
  CALM: [
    ["மைதானத்துல இப்போ கொஞ்சம் அமைதியான நிமிடம்.", "ரெண்டு அணியும் அடுத்த திட்டத்தை பொறுமையா போடுறாங்க."],
  ],
  INNINGS_BREAK: [
    ["முதல் இன்னிங்ஸ் முடிஞ்சது! {batTeam} {overs} ஓவர்ல {runs}/{wickets} அடிச்சிருக்காங்க!", "இலக்கு {target} ரன்! {bowlTeam} இப்போ சேஸிங் பண்ண வர்றாங்க!"],
    ["முதல் இன்னிங்ஸ் {runs} ரன்ல முடிவுக்கு வந்தது!", "{target} ரன்னை {bowlTeam} சேஸ் பண்ணுவாங்களா? பார்ப்போம்!"],
  ],
  MATCH_WIN: [
    ["வெற்றி! {winner} இந்த மேட்சை ஜெயிச்சிட்டாங்க! செம கொண்டாட்டம்!", "{loser} நல்லா போராடினாங்க! அடுத்த மேட்ச்ல கண்டிப்பா கம்பேக் கொடுப்பாங்க!"],
    ["ஆட்டம் முடிஞ்சது! {winner} மாஸ் வெற்றி!", "{loser} ரசிகர்களுக்கு கொஞ்சம் வருத்தம் தான், ஆனா கிரிக்கெட் எப்பவுமே சுவாரசியம்!"],
  ],
  LAST_OVER: [
    ["கடைசி ஓவர்! {ballsRemaining} பால்ல {runsNeeded} ரன் தேவை!", "மூச்சு பிடிச்சு பாருங்க! இந்த ஒரு ஓவர்ல தான் ஹீரோ யாருன்னு தெரியும்!"],
    ["கடைசி ஓவர் பரபரப்பு! {runsNeeded} ரன் தேவை {ballsRemaining} பந்துகள்!", "ஒரு சின்ன தவறு கூட மேட்சை மாத்திடும்!"],
  ],
  TWO_OVERS_LEFT: [
    ["இன்னும் 2 ஓவர் தான்! {ballsRemaining} பால்ல {runsNeeded} ரன் தேவை!", "இப்போ தான் ஆட்டம் செம சூடுபிடிக்குது!"],
    ["வெறும் ரெண்டு ஓவர் மீதி! {batTeam} அணிக்கு {runsNeeded} ரன் தேவை!", "ஸ்டேடியம் முழுக்க இப்போ செம டென்ஷன்!"],
  ],
  POWERPLAY_END: [
    ["பவர் பிளே முடிஞ்சது! முதல் ஆறு ஓவர்ல {runs}/{wickets}!", "இனிமேல் பீல்டர்கள் பிரிஞ்சு நிப்பாங்க — சாமர்த்தியமான ஆட்டம் தேவை!"],
  ],
  CHASE_UPDATE: [
    ["{batTeam} வெற்றிக்கு {ballsRemaining} பால்ல {runsNeeded} ரன் தேவை!", "தேவையான ரன் ரேட் {rrr}. ஒவ்வொரு பந்தும் ரொம்ப முக்கியம்!"],
  ],
};

function interpolateTemplate(template, vars = {}) {
  return String(template).replace(/\{(\w+)\}/g, (_, key) =>
    vars[key] !== undefined && vars[key] !== null ? String(vars[key]) : ''
  );
}

function getMatchContextVars(match) {
  const batTeam = match?.battingTeam?.name || 'Batting Team';
  const bowlTeam = match?.bowlingTeam?.name || 'Bowling Team';
  const runs = match?.score?.runs ?? 0;
  const wickets = match?.score?.wickets ?? 0;
  const legalBalls = match?.score?.legalBalls ?? 0;
  const overs = match?.score?.overs ?? '0.0';
  const maxBalls = (match?.maxOvers || 20) * 6;
  const ballsRemaining = Math.max(0, maxBalls - legalBalls);
  const target = match?.target ?? runs + 1;
  const runsNeeded = match?.target ? Math.max(0, match.target - runs) : 0;
  const rrr =
    ballsRemaining > 0 && runsNeeded > 0
      ? ((runsNeeded * 6) / ballsRemaining).toFixed(2)
      : '0.00';

  let winner = batTeam;
  let loser = bowlTeam;
  if (match?.innings === 2 && match?.target) {
    if (runs >= match.target) {
      winner = batTeam;
      loser = bowlTeam;
    } else {
      winner = bowlTeam;
      loser = batTeam;
    }
  }

  return {
    batTeam,
    bowlTeam,
    runs,
    wickets,
    overs,
    target,
    runsNeeded,
    ballsRemaining,
    rrr,
    winner,
    loser,
  };
}

export function resolveDialogueCategory(ball, match) {
  if (match?.inningsStatus === 'completed') {
    return match.innings === 2 ? 'MATCH_WIN' : 'INNINGS_BREAK';
  }

  const label = (ball?.label || 'DOT').toUpperCase();
  if (ball?.wicket || label === 'WICKET') return 'WICKET';
  if (label === 'REVIEW') return 'REVIEW';
  if (label.startsWith('NB') || label === 'NO BALL') return 'NO_BALL';
  if (label.startsWith('WD') || label === 'WIDE') return 'WIDE';
  if (label === 'SIX' || ball?.totalRuns >= 6) return 'SIX';
  if (label === 'FOUR' || ball?.totalRuns === 4) return 'FOUR';

  const legalBalls = match?.score?.legalBalls ?? 0;
  const maxBalls = (match?.maxOvers || 20) * 6;
  const ballsRemaining = maxBalls - legalBalls;

  // Situation-aware over & chase commentary.
  if (match?.innings === 2 && match?.target && match?.score) {
    const runsNeeded = match.target - (match.score.runs || 0);
    if (runsNeeded > 0 && ballsRemaining > 0) {
      if (ballsRemaining <= 6) {
        return 'LAST_OVER';
      }
      if (ballsRemaining <= 12) {
        return 'TWO_OVERS_LEFT';
      }
      if (ball?.seq && ball.seq % 6 === 0) {
        return 'CHASE_UPDATE';
      }
    }
  }

  if (legalBalls === 36) {
    return 'POWERPLAY_END';
  }

  if (label === 'DOT' || ball?.totalRuns === 0) return 'DOT';
  if (ball?.totalRuns === 1) return 'SINGLE';
  if (ball?.totalRuns === 2) return 'TWO';
  if (ball?.totalRuns === 3) return 'THREE';
  return 'SINGLE';
}

export function buildFunnyBanter(ball, match, lang = 'en', forcedEventType = null) {
  const eventType = forcedEventType || resolveDialogueCategory(ball, match);
  const bank = lang === 'ta' ? TAMIL_DIALOGUES : ENGLISH_DIALOGUES;
  const pairs = bank[eventType] || bank.DOT;
  const index = Math.abs(Number(ball?.seq) || 0) % pairs.length;
  const vars = getMatchContextVars(match);
  const [rawLine1, rawLine2] = pairs[index];
  const line1 = interpolateTemplate(rawLine1, vars);
  const line2 = interpolateTemplate(rawLine2, vars);

  const emotionEventMap = {
    MATCH_WIN: 'SIX',
    INNINGS_BREAK: 'NORMAL',
    LAST_OVER: 'CLOSE_FINISH',
    TWO_OVERS_LEFT: 'CLOSE_FINISH',
    POWERPLAY_END: 'CALM',
    CHASE_UPDATE: 'CLOSE_FINISH',
  };
  const deliveryEventType = emotionEventMap[eventType] || eventType;

  const emphasis =
    eventType === 'SIX' ||
    eventType === 'FOUR' ||
    eventType === 'WICKET' ||
    eventType === 'MATCH_WIN'
      ? 'strong'
      : 'normal';

  const rohanPlan = buildDeliveryPlan({
    speaker: 'rohan',
    language: lang,
    dialogue: line1,
    eventType: deliveryEventType,
    emphasis,
  });

  const meeraPlan = buildDeliveryPlan({
    speaker: 'meera',
    language: lang,
    dialogue: line2,
    eventType: deliveryEventType,
    emphasis,
    pauseBeforeMs: rohanPlan.turnGapMs,
  });

  // Preserve convenient `line` alias and semantic eventType for UI rendering.
  return [
    { ...rohanPlan, eventType, line: line1 },
    { ...meeraPlan, eventType, line: line2 },
  ];
}

const MALE_HINTS = [
  'valluvar',
  'david',
  'mark',
  'george',
  'daniel',
  'ravi',
  'rishi',
  'james',
  'alex',
  'guy',
  'andrew',
  'ryan',
  'brian',
  'male',
];

const FEMALE_HINTS = [
  'pallavi',
  'zira',
  'aria',
  'jenny',
  'samantha',
  'karen',
  'hazel',
  'susan',
  'heera',
  'veena',
  'neerja',
  'sonia',
  'female',
];

export function selectCommentatorVoices(voices = [], lang = 'en') {
  if (lang === 'ta') {
    const tamilVoices = voices.filter(
      (v) => /^ta/i.test(v.lang) || v.name.toLowerCase().includes('tamil')
    );

    if (tamilVoices.length > 0) {
      const firstMatch =
        tamilVoices.find((v) =>
          MALE_HINTS.some((h) => v.name.toLowerCase().includes(h))
        ) || tamilVoices[0];
      const secondMatch =
        tamilVoices.find(
          (v) =>
            v !== firstMatch &&
            FEMALE_HINTS.some((h) => v.name.toLowerCase().includes(h))
        ) ||
        tamilVoices.find((v) => v !== firstMatch) ||
        tamilVoices[0];

      // Swapped Tamil voices between Rohan and Meera as requested.
      return { male: secondMatch, female: firstMatch, hasRequestedLang: true };
    }

    return { male: null, female: null, hasRequestedLang: false };
  }

  const english = voices.filter((v) => /^en/i.test(v.lang));
  const pool = english.length > 0 ? english : voices;

  const male =
    pool.find((v) => MALE_HINTS.some((h) => v.name.toLowerCase().includes(h))) ||
    pool[0] ||
    null;

  const female =
    pool.find(
      (v) =>
        v !== male &&
        FEMALE_HINTS.some((h) => v.name.toLowerCase().includes(h))
    ) ||
    pool.find((v) => v !== male) ||
    pool[0] ||
    null;

  return { male, female, hasRequestedLang: pool.length > 0 };
}
