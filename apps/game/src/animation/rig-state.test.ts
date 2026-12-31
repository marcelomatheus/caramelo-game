import {describe,expect,it} from 'vitest';
import {DogAnimationIntent,GAIT_POINTS} from './rig-state';

describe('Caramelo rig animation intent',()=>{
  it('maps controller speeds to a continuous bounded gait range',()=>{
    const intent=new DogAnimationIntent();
    expect(GAIT_POINTS.map(g=>g.point)).toEqual([0,1.35,3.35,6.5]);
    expect(intent.step(.016,2.7,'idle')).toMatchObject({body:'locomotion',speed:2.7});
    expect(intent.step(.016,100,'idle').speed).toBe(6.5);
    expect(intent.step(.016,NaN,'idle').speed).toBe(0);
  });
  it('allows sniff and carry to coexist with movement',()=>{
    const intent=new DogAnimationIntent();
    expect(intent.step(.016,2.1,'sniff')).toMatchObject({body:'locomotion',expression:'sniff',expressionWeight:1});
    expect(intent.step(.016,6.5,'sniff')).toMatchObject({body:'locomotion',expressionWeight:.65});
    expect(intent.step(.016,3,'carry')).toMatchObject({body:'locomotion',expression:'carry'});
    expect(intent.step(.016,3,'idle').expressionWeight).toBe(0);
  });
  it('completes a bark even after input released, then resumes expression',()=>{
    const intent=new DogAnimationIntent();
    expect(intent.step(.016,3,'bark')).toMatchObject({expression:'bark',restartExpression:true});
    expect(intent.step(.25,3,'sniff')).toMatchObject({expression:'bark',restartExpression:false});
    intent.step(.25,3,'sniff');
    expect(intent.step(.25,3,'sniff').expression).toBe('sniff');
    expect(intent.step(.016,3,'bark').restartExpression).toBe(true);
  });
  it('does not replay a held bark indefinitely',()=>{
    const intent=new DogAnimationIntent();
    intent.step(.016,0,'bark');
    for(let i=0;i<4;i++)intent.step(.25,0,'bark');
    expect(intent.step(.016,0,'bark').expression).toBe('idle');
  });
  it('gives jump and landing priority and cancels stale bark',()=>{
    const intent=new DogAnimationIntent();
    intent.step(.02,4,'bark');
    expect(intent.step(.02,4,'jump')).toMatchObject({body:'jump',expression:'idle'});
    expect(intent.step(.2,4,'jump')).toMatchObject({body:'jump',expression:'idle'});
    expect(intent.step(.02,4,'land')).toMatchObject({body:'land',expression:'idle'});
    expect(intent.step(.25,4,'sniff')).toMatchObject({body:'land',expression:'idle'});
    expect(intent.step(.1,4,'sniff')).toMatchObject({body:'locomotion',expression:'sniff'});
  });
  it('infers a landing when a caller only provides the legacy jump pose',()=>{
    const intent=new DogAnimationIntent();
    intent.step(.016,0,'jump');
    expect(intent.step(.016,0,'idle').body).toBe('land');
  });
  it('does not restart a priority bark when a lower-priority happy pose enters',()=>{
    const intent=new DogAnimationIntent();
    intent.step(.02,0,'bark');
    expect(intent.step(.02,0,'happy')).toMatchObject({expression:'bark',restartExpression:false});
  });
  it('plays happy reaction once without restarting on every frame',()=>{
    const intent=new DogAnimationIntent();
    expect(intent.step(.016,0,'happy')).toMatchObject({expression:'react',restartExpression:true});
    expect(intent.step(.25,0,'happy').restartExpression).toBe(false);
    for(let i=0;i<4;i++)intent.step(.25,0,'happy');
    expect(intent.step(.016,0,'happy').expression).toBe('idle');
  });
});
