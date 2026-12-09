import { it, expect } from 'vitest';
import { render, fireEvent, screen, cleanup } from '@testing-library/react';
import { ProfileEditor } from '@/features/casting/profile-editor';
import { demoActors } from '@/features/casting/data';
import { useCastingStore } from '@/features/casting/store';
import { useLocale } from '@/features/localization/locale';
it('updates fees for existing actors with bundled portraits',()=>{
 const actor=demoActors[0];if(!actor)throw new Error('Actor missing');
 useLocale.setState({lang:'en'});useCastingStore.setState({actors:[actor]});
 render(<ProfileEditor actor={actor} onDone={()=>{}}/>);
 fireEvent.click(screen.getByRole('tab',{name:'Consent'}));
 fireEvent.change(screen.getByLabelText('Actor fees (₸ / shift)'),{target:{value:'123456'}});
 fireEvent.click(screen.getByRole('button',{name:'Save profile'}));
 expect(useCastingStore.getState().actors[0]?.financials?.dayRate).toBe(123456);
 expect(useCastingStore.getState().actors[0]?.primaryPhotoUrl).toBe(actor.primaryPhotoUrl);
 cleanup();useLocale.setState({lang:'ru'});
});
