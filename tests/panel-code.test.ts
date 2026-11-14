import { describe, expect, it } from 'vitest';
import { stripPanelCode } from '../server/classifier/panel-code.js';

describe('stripPanelCode', () => {
  it('keeps the label and drops the code, point bracket and explanation', () => {
    expect(stripPanelCode('N.11 : Report  >  [2 Points]  >  (البلاغ عن شتيمه)')).toBe('Report');
    expect(stripPanelCode('N.4 : AnyDesk > (مشكلة في الانديسك)')).toBe('AnyDesk');
  });

  it('keeps every label of a compound code so each purpose is scored', () => {
    expect(stripPanelCode('N.2 : Report > Recharge > [3 Points] > (شرح)')).toBe('Report / Recharge');
  });

  it('leaves uncoded reasons untouched', () => {
    expect(stripPanelCode('General Question')).toBe('General Question');
    expect(stripPanelCode('')).toBe('');
    expect(stripPanelCode(null)).toBeNull();
    expect(stripPanelCode(undefined)).toBeNull();
  });

  it('does not strip text that merely contains a colon', () => {
    expect(stripPanelCode('Account Recovery: password reset')).toBe('Account Recovery: password reset');
  });
});
