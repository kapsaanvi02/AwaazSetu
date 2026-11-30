import JSZip from 'jszip';
import type {
  DocxPreviewBlock,
  FieldType,
  FormFieldSchema,
  FormSchema,
  VaultProfile,
} from '../../src/types/forms.ts';

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function extractParagraphText(pXml: string): string {
  const texts: string[] = [];
  const regex = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(pXml)) !== null) {
    texts.push(decodeXmlEntities(m[1]));
  }
  return texts.join('').replace(/\s+/g, ' ').trim();
}

function isHeadingParagraph(pXml: string, text: string): boolean {
  if (/w:pStyle\s+w:val="(Heading|Title|Subtitle)/i.test(pXml)) return true;
  if (text.length > 0 && text.length <= 75 && text === text.toUpperCase() && /[A-Z]/.test(text)) {
    return true;
  }
  return false;
}

export function inferFieldTypeAndVault(label: string): {
  type: FieldType;
  vaultKey?: keyof VaultProfile;
  validationPattern?: string;
  validationMessage?: string;
} {
  const lower = label.toLowerCase();
  if (lower.includes('official') || lower.includes('office use') || lower.includes('bank use')) {
    return { type: 'official_use' };
  }
  if (lower.includes('signature') || lower.includes('thumb impression')) {
    return { type: 'signature_area' };
  }
  if (lower.includes('date of birth') || lower.includes('dob') || lower.includes('birth date') || /\bdate\b/.test(lower)) {
    return { type: 'date', vaultKey: lower.includes('birth') || lower.includes('dob') ? 'dob' : undefined };
  }
  if (lower.includes('mobile') || lower.includes('phone') || lower.includes('telephone') || lower.includes('contact no')) {
    return {
      type: 'phone',
      vaultKey: 'mobile',
      validationPattern: '^[6-9]\\d{9}$',
      validationMessage: 'Enter a valid 10-digit Indian mobile number.',
    };
  }
  if (lower.includes('email') || lower.includes('e-mail')) {
    return { type: 'email', vaultKey: 'email' };
  }
  if (lower.includes('pan') && !lower.includes('panchayat') && !lower.includes('company')) {
    return {
      type: 'pan',
      vaultKey: 'panNumber',
      validationPattern: '^[A-Z]{5}[0-9]{4}[A-Z]$',
      validationMessage: 'PAN must follow 10-character format (e.g., ABCDE1234F).',
    };
  }
  if (lower.includes('aadhaar') || lower.includes('aadhar')) {
    return {
      type: 'aadhaar',
      vaultKey: 'aadhaarNumber',
      validationPattern: '^(\\d{12}|)$',
      validationMessage: 'Aadhaar number must be 12 digits.',
    };
  }
  if (lower.includes('pin code') || lower.includes('pincode') || lower.includes('postal code')) {
    return {
      type: 'pincode',
      vaultKey: 'pincode',
      validationPattern: '^\\d{6}$',
      validationMessage: 'PIN code must be 6 digits.',
    };
  }
  if (lower.includes('address') || lower.includes('residence') || lower.includes('remarks')) {
    return { type: 'textarea', vaultKey: lower.includes('permanent') ? 'permanentAddress' : 'currentAddress' };
  }
  if (lower.includes('income') || lower.includes('amount') || lower.includes('deposit') || lower.includes('age') || lower.includes('marks')) {
    return { type: 'number', vaultKey: lower.includes('income') ? 'annualIncome' : undefined };
  }
  if (lower.includes('gender') || lower.includes('sex')) {
    return { type: 'select', vaultKey: 'gender' };
  }
  if (lower.includes('father') || lower.includes('mother') || lower.includes('guardian') || lower.includes('parent') || lower.includes('spouse')) {
    return { type: 'text', vaultKey: 'parentName' };
  }
  if (lower.includes('occupation') || lower.includes('profession')) {
    return { type: 'text', vaultKey: 'occupation' };
  }
  if (lower.includes('ifsc')) {
    return { type: 'text', vaultKey: 'ifscCode' };
  }
  if (lower.includes('course') || lower.includes('class') || lower.includes('qualification') || lower.includes('education')) {
    return { type: 'text', vaultKey: 'education' };
  }
  if (
    lower.includes('full name') ||
    lower.includes('applicant name') ||
    lower.includes('name of applicant') ||
    lower.includes('student name') ||
    lower.includes('candidate name') ||
    lower === 'name'
  ) {
    return { type: 'text', vaultKey: 'fullName' };
  }
  return { type: 'text' };
}

function buildFieldPrompts(label: string): Pick<FormFieldSchema, 'helpText' | 'questionPrompt'> {
  return {
    helpText: {
      en: `Field extracted from your uploaded document: "${label}".`,
      hi: `यह फ़ील्ड आपके अपलोड किए गए दस्तावेज़ से लिया गया है: "${label}"।`,
      hinglish: `Ye field aapke uploaded form se nikala gaya hai: "${label}".`,
    },
    questionPrompt: {
      en: `Please provide your "${label}" as requested on this form.`,
      hi: `कृपया इस फॉर्म के अनुसार "${label}" बताइए।`,
      hinglish: `Kripya is form ke hisaab se "${label}" bataiye.`,
    },
  };
}

function parseOptionsFromText(text: string): string[] | undefined {
  const matches = Array.from(text.matchAll(/(?:\[\s*\]|\(\s*\)|☐|□)\s*([A-Za-z0-9][A-Za-z0-9\s/&-]{1,35}?)(?=(?:\s+(?:\[\s*\]|\(\s*\)|☐|□)|$))/g));
  if (matches.length >= 2) {
    return matches.map((m) => m[1].trim()).filter(Boolean);
  }
  return undefined;
}

export async function parseDocxDocument(
  buffer: Buffer,
  filename: string
): Promise<{ schema: FormSchema; extractedText: string; warnings: string[] }> {
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(buffer);
  } catch {
    throw new Error('Could not open DOCX file. It may be corrupted or encrypted.');
  }

  const docEntry = zip.file('word/document.xml');
  if (!docEntry) {
    throw new Error('Invalid DOCX document structure (missing word/document.xml).');
  }

  const xml = await docEntry.async('string');
  const bodyMatch = xml.match(/<w:body>([\s\S]*?)<\/w:body>/);
  const bodyXml = bodyMatch ? bodyMatch[1] : xml;

  const warnings: string[] = [];
  const blocks: DocxPreviewBlock[] = [];
  const fields: FormFieldSchema[] = [];
  const extractedLines: string[] = [];

  let documentTitle = '';
  let issuerLabel = '';
  let currentSection = 'Document Fields';
  let fieldCounter = 0;

  // Tokenize top-level paragraphs and tables in body order
  const topBlockRegex = /(<w:tbl\b[\s\S]*?<\/w:tbl>|<w:p\b[\s\S]*?<\/w:p>)/g;
  let blockMatch: RegExpExecArray | null;
  let tableIdx = 0;
  let paragraphIdx = 0;

  while ((blockMatch = topBlockRegex.exec(bodyXml)) !== null) {
    const token = blockMatch[1];

    if (token.startsWith('<w:p')) {
      const text = extractParagraphText(token);
      if (!text) {
        paragraphIdx++;
        continue;
      }
      extractedLines.push(text);

      // Capture title / issuer from first headings
      if (!documentTitle && text.length >= 4 && text.length <= 120) {
        documentTitle = text;
        blocks.push({ kind: 'heading', text });
        paragraphIdx++;
        continue;
      }
      if (!issuerLabel && blocks.length === 1 && text.length <= 120 && !text.includes(':')) {
        issuerLabel = text;
        blocks.push({ kind: 'paragraph', text });
        paragraphIdx++;
        continue;
      }

      // Check for {{placeholder}} tokens
      const placeholderMatches = Array.from(text.matchAll(/\{\{\s*([^}]{1,60})\s*\}\}|<<\s*([^>]{1,60})\s*>>/g));
      if (placeholderMatches.length > 0) {
        let linkedId: string | undefined;
        for (const pm of placeholderMatches) {
          const rawToken = pm[0];
          const label = (pm[1] || pm[2] || '').replace(/[_-]+/g, ' ').trim();
          if (!label) continue;
          fieldCounter++;
          const id = `docx_field_${String(fieldCounter).padStart(3, '0')}`;
          linkedId = linkedId || id;
          const inferred = inferFieldTypeAndVault(label);
          const isOfficial = inferred.type === 'official_use';
          const isOptional = /optional|\(if any\)/i.test(label);
          fields.push({
            id,
            section: currentSection,
            label,
            originalLabel: label,
            type: inferred.type,
            required: !isOfficial && inferred.type !== 'signature_area' && !isOptional,
            officialOnly: isOfficial,
            vaultKey: inferred.vaultKey,
            validationPattern: inferred.validationPattern,
            validationMessage: inferred.validationMessage,
            page: 1,
            confidence: 0.94,
            docxBinding: {
              kind: 'placeholder',
              token: rawToken,
              paragraphIndex: paragraphIdx,
              originalSnippet: text,
            },
            ...buildFieldPrompts(label),
          });
        }
        blocks.push({ kind: 'paragraph', text, fieldId: linkedId });
        paragraphIdx++;
        continue;
      }

      // Check section heading
      if (isHeadingParagraph(token, text) && !text.includes('___') && !text.includes(':')) {
        currentSection = text.slice(0, 70);
        blocks.push({ kind: 'heading', text });
        paragraphIdx++;
        continue;
      }

      // Check inline blank: "1. Full Name: ____________" or "Date of Birth: ......" or "Email:"
      const inlineMatch = text.match(/^(?:\d+[.)]\s*)?([A-Za-z0-9][^:_\n]{1,65}?)\s*:\s*([_.\-]{2,}|\[.*?\])?\s*(.*)$/);
      const hasBlankPattern = /[_]{3,}|\.{4,}|\[\s*\]|\(\s*\)|☐/.test(text);

      if (inlineMatch || hasBlankPattern) {
        const rawLabel = (inlineMatch?.[1] || text.replace(/[_.\[\]()☐]+/g, ' ')).trim();
        const trailing = (inlineMatch?.[3] || '').trim();
        const options = parseOptionsFromText(text);
        if (rawLabel.length >= 2 && rawLabel.length <= 75) {
          fieldCounter++;
          const id = `docx_field_${String(fieldCounter).padStart(3, '0')}`;
          const inferred = inferFieldTypeAndVault(rawLabel);
          const isOfficial = inferred.type === 'official_use' || /official use/i.test(currentSection);
          const isOptional = /optional|\(if any\)/i.test(rawLabel + ' ' + trailing);
          const type: FieldType = options && options.length >= 2 && inferred.type === 'text' ? 'select' : inferred.type;

          fields.push({
            id,
            section: currentSection,
            label: rawLabel,
            originalLabel: rawLabel,
            type,
            required: !isOfficial && type !== 'signature_area' && !isOptional,
            officialOnly: isOfficial,
            options,
            vaultKey: inferred.vaultKey,
            validationPattern: inferred.validationPattern,
            validationMessage: inferred.validationMessage,
            page: 1,
            confidence: 0.88,
            docxBinding: {
              kind: options ? 'checkbox' : 'inline_blank',
              paragraphIndex: paragraphIdx,
              originalSnippet: text,
            },
            ...buildFieldPrompts(rawLabel),
          });
          blocks.push({ kind: 'paragraph', text, fieldId: id });
          paragraphIdx++;
          continue;
        }
      }

      blocks.push({ kind: 'paragraph', text });
      paragraphIdx++;
      continue;
    }

    // Table processing
    if (token.startsWith('<w:tbl')) {
      const rowsXml = Array.from(token.matchAll(/<w:tr\b[\s\S]*?<\/w:tr>/g)).map((m) => m[0]);
      const previewRows: Array<Array<{ text: string; fieldId?: string }>> = [];

      rowsXml.forEach((rowXml, rIdx) => {
        const cellsXml = Array.from(rowXml.matchAll(/<w:tc\b[\s\S]*?<\/w:tc>/g)).map((m) => m[0]);
        const cellTexts = cellsXml.map((c) => {
          const ps = Array.from(c.matchAll(/<w:p\b[\s\S]*?<\/w:p>/g)).map((m) => extractParagraphText(m[0]));
          return ps.filter(Boolean).join(' ').trim();
        });
        extractedLines.push(cellTexts.filter(Boolean).join(' | '));

        const previewRow: Array<{ text: string; fieldId?: string }> = cellTexts.map((ct) => ({ text: ct }));

        // Pair label cell -> adjacent empty or placeholder cell in 2-col or multi-col form tables
        for (let cIdx = 0; cIdx < cellTexts.length - 1; cIdx++) {
          const label = cellTexts[cIdx].replace(/[:*]+$/, '').trim();
          const valueCell = cellTexts[cIdx + 1];
          const valueCellLooksBlank =
            !valueCell ||
            /^[_.\-\s]+$/.test(valueCell) ||
            /\{\{.*?\}\}|<<.*?>>/.test(valueCell) ||
            /\[\s*\]|☐/.test(valueCell);

          if (label.length >= 2 && label.length <= 75 && valueCellLooksBlank) {
            fieldCounter++;
            const id = `docx_field_${String(fieldCounter).padStart(3, '0')}`;
            const inferred = inferFieldTypeAndVault(label);
            const options = parseOptionsFromText(valueCell);
            const isOfficial = inferred.type === 'official_use' || /official use/i.test(currentSection);
            const isOptional = /optional/i.test(cellTexts[cIdx]);
            const type: FieldType = options && options.length >= 2 && inferred.type === 'text' ? 'select' : inferred.type;

            fields.push({
              id,
              section: currentSection,
              label,
              originalLabel: label,
              type,
              required: !isOfficial && type !== 'signature_area' && !isOptional,
              officialOnly: isOfficial,
              options,
              vaultKey: inferred.vaultKey,
              validationPattern: inferred.validationPattern,
              validationMessage: inferred.validationMessage,
              page: 1,
              confidence: 0.92,
              docxBinding: {
                kind: 'table_cell',
                tableIndex: tableIdx,
                rowIndex: rIdx,
                cellIndex: cIdx + 1,
                originalSnippet: cellTexts[cIdx],
              },
              ...buildFieldPrompts(label),
            });
            previewRow[cIdx + 1] = { text: valueCell, fieldId: id };
          }
        }

        previewRows.push(previewRow);
      });

      blocks.push({ kind: 'table', rows: previewRows });
      tableIdx++;
    }
  }

  if (fields.length === 0) {
    warnings.push('No explicit blank lines, placeholders, or form table cells were found in this DOCX. Review and add fields if needed.');
  }

  const cleanTitle = documentTitle || filename.replace(/\.docx$/i, '');
  const schema: FormSchema = {
    id: `docx-${Date.now()}`,
    title: cleanTitle,
    subtitle: `Extracted from ${filename} (Word DOCX)`,
    category: 'physical',
    isDemo: false,
    issuerLabel: issuerLabel || 'Uploaded Word Document',
    documentType: 'uploaded_docx_form',
    documentPurpose: `Word form parsed directly from ${filename}`,
    pageCount: 1,
    sourceKind: 'uploaded_docx',
    incompleteExtraction: fields.length === 0,
    extractionWarnings: warnings,
    docxBlocks: blocks,
    analysisSource: 'local_docx_parser',
    analysisNote: `Extracted ${fields.length} field(s) and document tables directly from ${filename}.`,
    requiredDocuments: [
      { id: 'supporting_id', label: 'Identity / Supporting Proof', hint: 'Attach if requested by this form', required: false },
    ],
    fields,
  };

  return {
    schema,
    extractedText: extractedLines.join('\n'),
    warnings,
  };
}

export async function fillOriginalDocxDocument(params: {
  originalBuffer: Buffer;
  schema: FormSchema;
  values: Record<string, string>;
}): Promise<Uint8Array> {
  const { originalBuffer, schema, values } = params;
  const zip = await JSZip.loadAsync(originalBuffer);
  const docEntry = zip.file('word/document.xml');
  if (!docEntry) {
    throw new Error('Original DOCX content missing.');
  }

  let xml = await docEntry.async('string');

  // 1. Replace placeholder bindings cleanly anywhere in document.xml
  for (const field of schema.fields) {
    if (field.officialOnly || field.type === 'official_use' || field.type === 'signature_area') continue;
    const val = (values[field.id] || '').trim();
    if (!val) continue;

    if (field.docxBinding?.kind === 'placeholder' && field.docxBinding.token) {
      xml = xml.split(field.docxBinding.token).join(escapeXml(val));
    }
  }

  // 2. Update table_cell and inline_blank bindings cleanly inside matching table cells / paragraphs
  const tableMatches = Array.from(xml.matchAll(/<w:tbl\b[\s\S]*?<\/w:tbl>/g));
  const tableFields = schema.fields.filter(
    (f) =>
      f.docxBinding?.kind === 'table_cell' &&
      !f.officialOnly &&
      f.type !== 'official_use' &&
      f.type !== 'signature_area' &&
      (values[f.id] || '').trim()
  );

  if (tableFields.length > 0 && tableMatches.length > 0) {
    // Rebuild tables in reverse offset order so indices remain valid
    const replacements: Array<{ start: number; end: number; content: string }> = [];

    tableMatches.forEach((tMatch, tIdx) => {
      const relevant = tableFields.filter((f) => f.docxBinding?.tableIndex === tIdx);
      if (relevant.length === 0 || tMatch.index === undefined) return;

      let tableXml = tMatch[0];
      const rowMatches = Array.from(tableXml.matchAll(/<w:tr\b[\s\S]*?<\/w:tr>/g));
      const rowReplacements: Array<{ start: number; end: number; content: string }> = [];

      rowMatches.forEach((rMatch, rIdx) => {
        const rowFields = relevant.filter((f) => f.docxBinding?.rowIndex === rIdx);
        if (rowFields.length === 0 || rMatch.index === undefined) return;

        let rowXml = rMatch[0];
        const cellMatches = Array.from(rowXml.matchAll(/<w:tc\b[\s\S]*?<\/w:tc>/g));
        const cellReplacements: Array<{ start: number; end: number; content: string }> = [];

        for (const rf of rowFields) {
          const cIdx = rf.docxBinding?.cellIndex ?? -1;
          const cellMatch = cellMatches[cIdx];
          if (!cellMatch || cellMatch.index === undefined) continue;

          const val = escapeXml((values[rf.id] || '').trim());
          let cellXml = cellMatch[0];

          if (/<w:t(?:\s[^>]*)?>[\s\S]*?<\/w:t>/.test(cellXml)) {
            let replacedFirst = false;
            cellXml = cellXml.replace(/<w:t(?:\s[^>]*)?>[\s\S]*?<\/w:t>/g, () => {
              if (!replacedFirst) {
                replacedFirst = true;
                return `<w:t xml:space="preserve">${val}</w:t>`;
              }
              return '<w:t></w:t>';
            });
          } else if (cellXml.includes('</w:p>')) {
            cellXml = cellXml.replace('</w:p>', `<w:r><w:t xml:space="preserve">${val}</w:t></w:r></w:p>`);
          } else {
            cellXml = cellXml.replace('</w:tc>', `<w:p><w:r><w:t xml:space="preserve">${val}</w:t></w:r></w:p></w:tc>`);
          }

          cellReplacements.push({
            start: cellMatch.index,
            end: cellMatch.index + cellMatch[0].length,
            content: cellXml,
          });
        }

        for (const cr of cellReplacements.sort((a, b) => b.start - a.start)) {
          rowXml = rowXml.slice(0, cr.start) + cr.content + rowXml.slice(cr.end);
        }

        rowReplacements.push({
          start: rMatch.index,
          end: rMatch.index + rMatch[0].length,
          content: rowXml,
        });
      });

      for (const rr of rowReplacements.sort((a, b) => b.start - a.start)) {
        tableXml = tableXml.slice(0, rr.start) + rr.content + tableXml.slice(rr.end);
      }

      replacements.push({
        start: tMatch.index,
        end: tMatch.index + tMatch[0].length,
        content: tableXml,
      });
    });

    for (const tr of replacements.sort((a, b) => b.start - a.start)) {
      xml = xml.slice(0, tr.start) + tr.content + xml.slice(tr.end);
    }
  }

  // 3. Update inline_blank / checkbox bindings in paragraphs
  const inlineFields = schema.fields.filter(
    (f) =>
      (f.docxBinding?.kind === 'inline_blank' || f.docxBinding?.kind === 'checkbox') &&
      !f.officialOnly &&
      f.type !== 'official_use' &&
      f.type !== 'signature_area' &&
      (values[f.id] || '').trim()
  );

  if (inlineFields.length > 0) {
    const pMatches = Array.from(xml.matchAll(/<w:p\b[\s\S]*?<\/w:p>/g));
    const pReplacements: Array<{ start: number; end: number; content: string }> = [];

    for (const field of inlineFields) {
      const pIdx = field.docxBinding?.paragraphIndex;
      const val = (values[field.id] || '').trim();
      const targetMatch =
        typeof pIdx === 'number' && pMatches[pIdx]
          ? pMatches[pIdx]
          : pMatches.find((m) => extractParagraphText(m[0]).includes(field.originalLabel || field.label));
      if (!targetMatch || targetMatch.index === undefined) continue;

      let pXml = targetMatch[0];
      const safeVal = escapeXml(val);
      if (/[_]{3,}|\.{4,}/.test(pXml)) {
        let done = false;
        pXml = pXml.replace(/[_]{3,}|\.{4,}/g, (orig) => {
          if (!done) {
            done = true;
            return safeVal;
          }
          return orig;
        });
      } else {
        pXml = pXml.replace(
          '</w:p>',
          `<w:r><w:t xml:space="preserve"> ${safeVal}</w:t></w:r></w:p>`
        );
      }

      pReplacements.push({
        start: targetMatch.index,
        end: targetMatch.index + targetMatch[0].length,
        content: pXml,
      });
    }

    for (const pr of pReplacements.sort((a, b) => b.start - a.start)) {
      xml = xml.slice(0, pr.start) + pr.content + xml.slice(pr.end);
    }
  }

  zip.file('word/document.xml', xml);
  return zip.generateAsync({ type: 'uint8array' });
}
