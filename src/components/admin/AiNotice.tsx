'use client'
import React from 'react'
import { useFormFields } from '@payloadcms/ui'
import { useT } from './useT'

const names: Record<string, string> = {
  title: 'اسم المشروع', summary: 'الوصف القصير', developer: 'المطوّر', area: 'المنطقة', status: 'الحالة', startingPrice: 'السعر يبدأ من',
  handover: 'التسليم', completionPercent: 'نسبة الإنجاز', propertyTypes: 'أنواع الوحدات', bedroomsMin: 'غرف من', bedroomsMax: 'غرف إلى',
  sizeFrom: 'مساحة من', sizeTo: 'مساحة إلى', paymentPlan: 'خطة الدفع', units: 'الوحدات', permitNumber: 'رقم التصريح',
}

/** Banner on a project made from a brochure: which fields the AI filled. They stay highlighted until "reviewed" is ticked. */
export function AiNotice() {
  const { T } = useT()
  const filled = useFormFields(([f]) => f.aiFilled?.value) as string[] | undefined
  if (!Array.isArray(filled) || !filled.length) return null
  // the field's own box only: .field-type > .field-type__wrap > div > #field-x (not the rows/tabs around it)
  const css = filled.map((k) => `.field-type:has(> .field-type__wrap > div > [id="field-${k}"]), .field-type:has(> .field-type__wrap [id="field-${k}"]):not(:has(.field-type))`).join(',')
  return (
    <div className="ys-ai">
      <style>{`${css} { background: #FFF4E5 !important; box-shadow: 0 0 0 6px #FFF4E5, 0 0 0 7px #FFB020 !important; border-radius: 10px; }`}</style>
      <b>✨ {T('الحقول دي اتملت أوتوماتيك من البروشور')}</b>
      <p>{filled.map((k) => T(names[k] || k)).join(' · ')}</p>
      <small>{T('راجعها، وبعدين علّم «راجعت البيانات» في الجنب. مش هينفع يتنشر قبلها.')}</small>
    </div>
  )
}
