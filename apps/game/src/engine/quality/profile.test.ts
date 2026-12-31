import {describe,expect,it} from 'vitest';
import {getRenderPixelRatio,QUALITY_PROFILES} from './profile';
describe('Quality profile',()=>{
  it('reduces desktop low-profile fill rate and caps high-DPI drawing',()=>{
    expect(getRenderPixelRatio('low',1)).toBe(.75);
    expect(getRenderPixelRatio('low',3)).toBe(.75);
    expect(getRenderPixelRatio('medium',1)).toBe(1);
    expect(getRenderPixelRatio('medium',3)).toBe(1.4);
    expect(getRenderPixelRatio('high',3)).toBe(2);
    expect(getRenderPixelRatio('high',NaN)).toBe(1);
  });
  it('avoids shadow passes on low and budgets medium below high',()=>{
    expect(QUALITY_PROFILES.low.shadows).toBe(false);
    expect(QUALITY_PROFILES.medium.shadows).toBe(true);
    expect(QUALITY_PROFILES.medium.shadowResolution).toBeLessThan(QUALITY_PROFILES.high.shadowResolution);
    expect(QUALITY_PROFILES.medium.shadowDistance).toBeLessThan(QUALITY_PROFILES.high.shadowDistance);
  });
});
