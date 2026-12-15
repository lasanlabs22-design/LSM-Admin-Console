'use client';

import { useState } from 'react';
import BusinessForm from './BusinessForm';

export default function AddBusiness() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn btn-primary shrink-0">
        + Add business
      </button>
      {open && <BusinessForm onClose={() => setOpen(false)} />}
    </>
  );
}
