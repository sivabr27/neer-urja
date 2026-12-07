import React, { useEffect, useRef } from 'react';
import { mountField } from '../legacy/field.js';
import { PageHead, Prov } from '../components/ui.jsx';

export default function FieldApps() {
  const ref = useRef();
  useEffect(() => { mountField(ref.current); return () => { const a = ref.current && ref.current.querySelector('audio'); if (a) a.pause(); }; }, []);
  return (
    <>
      <PageHead title="Field apps" sub="What the village sees: a preview of the Jal Sathi app (planned for Android, works offline) for enrolment and flow tests, and the farmer's 7 pm Hindi call and weekly SMS on any keypad phone."
        src="Interactive preview. The audio is the real Hindi call script; the farmers are synthetic.">
        <Prov k="sim" note="Live preview of the field app and IVR flow. Audio is the real Hindi call script." />
      </PageHead>
      <div className="field-host" ref={ref} />
    </>
  );
}
