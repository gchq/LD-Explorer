/* (c) Crown Copyright GCHQ */

import { DataFactory } from 'n3';
import type { Term } from '@rdfjs/types';
import { SKOLEM_PREFIX, skolemizeQuad } from './skolem';

const { quad, namedNode, blankNode, literal, defaultGraph } = DataFactory;
const p = namedNode('urn:example:p');
const isSkolem = (t: Term) => t.termType === 'NamedNode' && t.value.startsWith(SKOLEM_PREFIX);

describe('skolemization', () => {
	it('replaces blank node subjects, objects and graphs with skolem IRIs', () => {
		const result = skolemizeQuad(quad(blankNode('a'), p, blankNode('b'), blankNode('g')), 'i1');

		for (const term of [result.subject, result.object, result.graph]) {
			expect(isSkolem(term)).toBe(true);
			expect(term.termType).toBe('NamedNode');
		}
	});

	it('maps the same label to the same IRI within an import', () => {
		const one = skolemizeQuad(quad(blankNode('a'), p, literal('x')), 'i1');
		const two = skolemizeQuad(quad(namedNode('urn:s'), p, blankNode('a')), 'i1');
		expect(one.subject.equals(two.object)).toBe(true);
	});

	it('keeps the same label from different imports apart', () => {
		const one = skolemizeQuad(quad(blankNode('b0'), p, literal('x')), 'i1');
		const two = skolemizeQuad(quad(blankNode('b0'), p, literal('x')), 'i2');
		expect(one.subject.equals(two.subject)).toBe(false);
	});

	it('leaves named nodes, literals and the default graph alone', () => {
		const original = quad(namedNode('urn:s'), p, literal('x'), defaultGraph());
		expect(skolemizeQuad(original, 'i1').equals(original)).toBe(true);
	});

	it('skolemizes blank nodes inside triple terms', () => {
		const inner = quad(blankNode('a'), p, literal('x'));
		const result = skolemizeQuad(quad(inner as never, p, literal('y')), 'i1');
		expect(isSkolem((result.subject as never as { subject: Term }).subject)).toBe(true);
	});
});
