import { describe, expect, it } from 'vitest';
import { clearSave, decodeSave, readSave, writeSave, type PrototypeSave, type StoragePort } from './prototypeSave';
import { coerceSettings, DEFAULT_SETTINGS, readSettings, writeSettings } from './settings';

function memory(): StoragePort {
  const values = new Map<string,string>();
  return {getItem:key=>values.get(key)??null,setItem:(k,v)=>{values.set(k,v)},removeItem:k=>{values.delete(k)}};
}
const checkpoint:PrototypeSave={version:1,mission:{version:1,completedMissions:['ch01.wake'],checkpointId:'cp.ch01.awake'},position:[0,0,9],scarf:false};
describe('checkpoint persistence',()=>{
  it('round trips a canonical prefix and erases it on new game',()=>{
    const store=memory();
    expect(writeSave(checkpoint,store)).toBe(true);
    expect(readSave(store)).toEqual(checkpoint);
    expect(clearSave(store)).toBe(true);
    expect(readSave(store)).toBeNull();
  });
  it('rejects missing fields, incompatible checkpoint, unknown missions, corrupt coordinates and orphan scarf',()=>{
    expect(decodeSave('broken JSON')).toBeNull();
    expect(decodeSave('null')).toBeNull();
    expect(decodeSave(JSON.stringify({...checkpoint,position:[0, null, 0]}))).toBeNull();
    expect(decodeSave(JSON.stringify({...checkpoint,position:[99999,0,0]}))).toBeNull();
    expect(decodeSave(JSON.stringify({...checkpoint,scarf:true}))).toBeNull();
    expect(decodeSave(JSON.stringify({...checkpoint,mission:{...checkpoint.mission,checkpointId:'unknown'}}))).toBeNull();
    expect(decodeSave(JSON.stringify({...checkpoint,mission:{...checkpoint.mission,completedMissions:['ch01.bread']}}))).toBeNull();
  });
  it('keeps existing saves compatible and validates reputation records',()=>{
    const withReputation={...checkpoint,reputation:{trovao:-15,lourdes:0,miguel:25}};
    expect(decodeSave(JSON.stringify(withReputation))).toEqual(withReputation);
    expect(decodeSave(JSON.stringify({...checkpoint,reputation:{trovao:101}}))).toBeNull();
    expect(decodeSave(JSON.stringify({...checkpoint,reputation:['invalid']}))).toBeNull();
  });
  it('does not crash when private storage denies access',()=>{
    const broken:StoragePort={getItem:()=>{throw Error('denied')},setItem:()=>{throw Error('denied')},removeItem:()=>{throw Error('denied')}};
    expect(readSave(broken)).toBeNull();
    expect(writeSave(checkpoint,broken)).toBe(false);
    expect(clearSave(broken)).toBe(false);
    expect(readSettings(broken)).toEqual(DEFAULT_SETTINGS);
    expect(writeSettings(DEFAULT_SETTINGS,broken)).toBe(false);
  });
  it('stores settings independently and sanitizes volume',()=>{
    const store=memory();
    writeSave(checkpoint,store);
    writeSettings({quality:'low',volume:.6},store);
    expect(readSettings(store)).toEqual({quality:'low',volume:.6});
    clearSave(store);
    expect(readSettings(store)).toEqual({quality:'low',volume:.6});
    expect(coerceSettings({quality:'ultra',volume:2})).toEqual({quality:'medium',volume:1});
    expect(coerceSettings({volume:NaN})).toEqual(DEFAULT_SETTINGS);
  });
});
