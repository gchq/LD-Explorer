/* (c) Crown Copyright GCHQ */

import type { BlankNode, NamedNode, Quad, Term } from '@rdfjs/types';
import { DataFactory } from 'n3';

const { namedNode, quad } = DataFactory;

/**
 * Blank nodes are replaced with IRIs under the RDF 1.1 ".well-known/genid" convention
 * (https://www.w3.org/TR/rdf11-concepts/#section-skolemization). The ".invalid" TLD
 * guarantees these IRIs can never resolve or collide with real data.
 */
export const SKOLEM_PREFIX = 'https://ld-explorer.invalid/.well-known/genid/';

/** Create the IRI that replaces a blank node for a given import. */
export function skolemizeBlankNode(term: BlankNode, importId: string): NamedNode {
	return namedNode(`${SKOLEM_PREFIX}${importId}/${term.value}`);
}

function skolemizeTerm<T extends Term>(term: T, importId: string): Term {
	if (term.termType === 'BlankNode') return skolemizeBlankNode(term, importId);
	if (term.termType === 'Quad') return skolemizeQuad(term as unknown as Quad, importId);
	return term;
}

/**
 * Replace every blank node in a quad with a skolem IRI.
 */
export function skolemizeQuad(q: Quad, importId: string): Quad {
	return quad(
		skolemizeTerm(q.subject, importId) as Quad['subject'],
		q.predicate, // predicates can never be blank nodes.
		skolemizeTerm(q.object, importId) as Quad['object'],
		skolemizeTerm(q.graph, importId) as Quad['graph']
	);
}
