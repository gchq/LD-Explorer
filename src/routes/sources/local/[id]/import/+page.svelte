<!-- (c) Crown Copyright GCHQ -->

<script lang="ts">
	import { resolve } from '$app/paths';
	import {
		Alert,
		Button,
		Link,
		Switch,
		Tab,
		TabNavigation,
		TabPanel,
		TextField
	} from '#lib/components/index.ts';
	import {
		importJsonLDDocument,
		importRdfDocument,
		importRdfaDocument,
		type ImportOptions
	} from '#lib/util/source.util.ts';
	import type { IcValueEventDetail } from '@ukic/web-components';
	import type { LocalSource } from '#lib/stores/sources/local-sources.store.ts';
	import type { PageData } from './$types';
	import { PageView } from '#lib/components/views/index.ts';
	import { PrefixBrowserView } from '#lib/components/views/index.ts';
	import { goto } from '$app/navigation';

	interface Props {
		data: PageData;
	}
	let { data }: Props = $props();
	let source = $derived({ ...data.source });

	type ImportType = 'rdf' | 'rdfa' | 'json-ld';
	type ImportTypes = {
		[key in ImportType]: {
			label: string;
			helperText: string;
			importFunction: (
				source: LocalSource,
				document: string,
				options?: ImportOptions
			) => Promise<void>;
		};
	};

	const LocalDataSourceImportTab = {
		Document: 0,
		PrefixBrowser: 1
	};

	// State
	let document = $state('');
	let parseError = $state('');
	let selectedTabIndex = $state(LocalDataSourceImportTab.Document);
	let currentImportType: ImportType = $state('rdf');
	let skolemize = $state(true);

	// Validation
	let validationEnabled = $state(false);
	let valid = $derived(document.trim().length > 0);

	const imports: ImportTypes = {
		rdf: {
			label: 'RDF',
			helperText: 'Supported document formats are Turtle, TriG, N-Triples, or N-Quads',
			importFunction: importRdfDocument
		},
		rdfa: {
			label: 'RDFa',
			helperText: '',
			importFunction: importRdfaDocument
		},
		'json-ld': {
			label: 'JSON-LD',
			helperText: '',
			importFunction: importJsonLDDocument
		}
	} as const;

	// Events
	async function handleSubmit(e: Event) {
		e.preventDefault();
		validationEnabled = true;

		if (valid)
			imports[currentImportType]
				.importFunction(source, document, { skolemize })
				.then(() => goto(resolve('sources')))
				.catch((err: Error) => (parseError = err.message));
	}

	function handleImportTypeChanged(e: CustomEvent<IcValueEventDetail>) {
		currentImportType = e.detail.value as ImportType;
		selectedTabIndex = LocalDataSourceImportTab.Document;
	}
</script>

<PageView
	heading="Import to local source"
	subheading="Import a new RDF document into a local data source."
>
	<ic-typography>Import data into the <strong>{source.name}</strong> datasource.</ic-typography>

	<ic-select
		class="mt-4 mb-10 block"
		value={currentImportType}
		onicChange={handleImportTypeChanged}
		label="Import format"
		options={Object.entries(imports).map(([value, { label }]) => ({ label, value }))}
	></ic-select>

	<TabNavigation bind:selectedTabIndex>
		<Tab title="Document" />
		<Tab
			title="Prefix Browser"
			selected={selectedTabIndex == LocalDataSourceImportTab.PrefixBrowser}
			disabled={currentImportType == 'json-ld'}
		/>

		{#snippet panels()}
			<TabPanel>
				<form onsubmit={handleSubmit}>
					{#if parseError.length > 0}
						<Alert variant="error" heading="Document Parse Error" message={parseError} />
					{/if}

					<TextField
						codeEditor
						label={`${imports[currentImportType].label} document`}
						bind:value={document}
						rows={10}
						helperText={imports[currentImportType].helperText}
						isValid={valid && parseError.length == 0}
						{validationEnabled}
						validationErrorMessage={`Please provide a valid ${imports[currentImportType].label} document`}
					/>

					<Switch
						label="Skolemize blank nodes"
						helperText="Replace blank nodes with generated IRIs so they can be followed in the explorer."
						bind:checked={skolemize}
						onchange={() => {}}
					/>

					<Button className="mt-6" label="Import" type="submit" variant="primary" />
					<Link htmlClass="block mt-2" href={resolve('sources')}>Back to Sources</Link>
				</form>
			</TabPanel>
			<TabPanel>
				<PrefixBrowserView
					{document}
					onAddPrefix={(prefix) => (document = `${prefix}\n${document}`)}
					description="Add common prefixes to your imported document."
				/>
			</TabPanel>
		{/snippet}
	</TabNavigation>
</PageView>
