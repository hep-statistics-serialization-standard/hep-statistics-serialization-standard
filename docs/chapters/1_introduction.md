---
bibliography: hs3.bib
---

# Introduction

_This introductory text is non-normative. Sections of this chapter that are non-normative are marked as such; all other sections are normative._

It is widely agreed upon that the publication of likelihood models from high energy physics experiments is imperative for the preservation and public access to these results. Detailed arguments have been made elsewhere already [@Cranmer_2022]. This document sets out to provide a standardized format to publish and archive statistical models of any size and across a wide range of mathematical formalisms in a way that is readable by both humans and machines.
With the introduction of `pyhf` [@pyhf; @pyhf-joss], a `JSON` format for likelihood serialization has been put forward. However, an interoperable format that encompasses likelihoods with a scope beyond stacks of binned histograms was lacking. With the release of `ROOT` 6.26/00 [@root] and the experimental `RooJSONFactoryWSTool` therein, this gap has now been filled.
This document sets out to document the syntax and features of the Statistics Serialization Standard (HS${}^3$) for likelihoods and statistical models in general, as to be adopted by any HS${}^3$-compatible statistics framework. The examples in this document employ the `JSON` notation, but are intended to encompass also representations as `YAML` or `TOML`.

## How to use this document

_This section is non-normative._

Developers of statistical toolkits are invited to specifically refer to versions of this document relating to the support of this standard in their respective implementations.
Please note that this document as well as the HS${}^3$ standard are still in development and can still undergo minor and major changes in the future. This document describes the syntax of HS${}^3$ version 0.3. Documents conforming to this version identify themselves with `"hs3_version": "0.3"` (see [Metadata](#sec:metadata){reference-type="ref" reference="sec:metadata"}).

## Statistical semantics of HS${}^3$ {#sec:hs3-semantics}

### Statistical models, probability distributions and parameters {#sec:models-and-parameters}

HS${}^3$ takes a "forward-modelling" approach throughout: a statistical model $m$ maps a space $\Theta$ of free parameters $\theta$ to a space of probability distributions that describe the possible outcomes of a specific experiment. For any given parameters $\theta$, the model returns a concrete probability distribution $m(\theta)$. Observed data $x$ is then treated as random variate, presumed to be drawn from the model: $x \sim m(\theta)$.
Parameters in HS${}^3$ are always named, so semantically the elements of a parameter space $\Theta$ are records $\theta$ (i.e. tuples in which every entry has a name). Even if there is only a single free parameter, $\theta$ [should]{.smallcaps} be thought of as a single-entry record. In the current version of this standard, parameter tuples [must]{.smallcaps} be flat and only consist of real numbers (or strings for categorical parameters); vector-valued or nested entries are not supported yet. Future versions of the standard will likely be less restrictive, especially with respect to discrete or vector-valued parameters. Parameter domains defined as part of this standard [may]{.smallcaps} be of various types, even though the current version only supports product domains. Future versions are likely to be less restrictive in this regard.
Mathematically and computationally, it is often convenient to treat parameters as flat real-valued vectors instead of records, it is the responsibility of the implementation to map between these different views of parameters when and where necessary.
Probability distributions in HS${}^3$ (see
[Distributions](#sec:distributions){reference-type="ref" reference="sec:distributions"}) are typically parameterized. Any instance of a distribution that has some of its parameters bound to names instead of concrete values, e.g. $m = d_{\mu = a, \sigma = 0.7, \lambda = b, ...}$, constitutes a valid statistical model $m(\theta)$ with model parameters $\theta = (a, b)$.
When probability distributions are combined via a Cartesian product (see
[Product distribution](#sec:product-distribution){reference-type="ref" reference="sec:product-distribution"}), then the records that contain their free parameter values are merged by name: a name that occurs in several of them denotes one and the same parameter. So $m = d_{\mu = a, \sigma = b} \times d_{\mu = c, \sigma = 0.7}$ constitutes a model $m(\theta)$ with model parameters $\theta = (a, b, c)$, and $m = d_{\mu = a, \sigma = b} \times d_{\mu = a, \sigma = 0.7}$ a model with model parameters $\theta = (a, b)$.
Distribution parameters [may]{.smallcaps} also be bound to the output of functions, and if those functions have inputs that are bound to names instead of values (or again bound to such functions, recursively), then those names become part of the model parameters. A configuration $m = d_{\mu = a, \sigma = 0.7, \lambda = f}, f = \texttt{sum}(4.2, g), g = \texttt{sum}(1.3, b)$, for example, also constitutes a (different) model $m(\theta)$ with parameters $\theta = (a, b)$.
If all parameter values of a probability distribution are set to concrete values, so if there are not directly (or indirectly via functions) bound to names, we call this probability distribution a concrete distribution here. Such distributions can be used as Bayesian
priors (see [Bayesian inference](#sec:bayesian-inference){reference-type="ref" reference="sec:bayesian-inference"}).

The variates of all distributions (so the possible results of random draws from them) are currently always records (this [may]{.smallcaps} be relaxed in future versions of this standard). So even instances of univariate distributions, like the normal distribution, have variates structured like $(a = \ldots,)$. Individual names are assigned to each entry of such record-valued variates.

Future versions of the standard [may]{.smallcaps} support array-shaped and record-of-arrays-shaped variates and parameters.

### Global namespace {#sec:global-namespace}

The names of all named HS${}^3$ objects (distributions, functions, likelihoods, data, parameters, variables, domains, parameter points, etc.) form a single namespace and [must]{.smallcaps} be unique within an HS${}^3$ document. The names assigned to variate record entries and data fields/axes are not part of the global namespace. Neither are the names of analyses (see [Analyses](#sec:analyses){reference-type="ref" reference="sec:analyses"}): the names of analyses [must]{.smallcaps} be unique among all analyses in an HS${}^3$ document, but an analysis [may]{.smallcaps} have the same name as an object in the global namespace, for example the likelihood it refers to. Future versions of this standard [may]{.smallcaps} restrict the latter.

Only the definition of a named object introduces a name into the global namespace. Places where a name is merely used to refer to an existing object do not introduce a new name. In particular, the entries of `parameters` in a parameter point (see [Parameter points](#sec:parameterpoints){reference-type="ref" reference="sec:parameterpoints"}) refer to parameters of the model rather than defining new named objects, so the same parameter name [may]{.smallcaps} appear in several parameter points without violating the uniqueness requirement.

HS${}^3$ implementations will typically provide a renaming/aliasing mechanism that can be used to resolve name clashes when using
multiple HS${}^3$ documents together, e.g. for combined analyses.

#### Identifiers {#sec:identifiers}

The names of HS${}^3$ objects that can be referenced from generic expressions, i.e. parameters, variables, functions and distributions, [must]{.smallcaps} be identifiers matching the regular expression `[A-Za-z_][A-Za-z0-9_]*`: an ASCII letter or underscore, followed by any number of ASCII letters, digits or underscores. The generic expression language (see [Generic Expressions](#sec:generic_expression){reference-type="ref" reference="sec:generic_expression"}) relies on this, since symbols in an expression that are not defined by the expression language refer to these objects by name, and names containing other characters could not be written there without an escaping mechanism.

The names that the generic expression language reserves for itself, i.e. `PI`, `EULER`, `TRUE`, `FALSE`, `ifelse` and the names of the functions listed in [Generic Expressions](#sec:generic_expression){reference-type="ref" reference="sec:generic_expression"}, [must not]{.smallcaps} be used as the name of any of these objects.

The names of data sets, likelihoods, analyses, domains and parameter points [should]{.smallcaps} follow the same rule, but are not [required]{.smallcaps} to.

### Identity {#sec:identity}

Names in HS${}^3$ are labels and carry no meaning of their own. Whether two nodes of the computational graph described by a document are the same is therefore decided by what they encode and not by how they are named. Two nodes are _identical_ if an implementation cannot distinguish them:

- A parameter, a variable or a data axis is identical only to itself, that is, to the object of the same name.
- Two numeric literals are identical if they are the same number in the number representation used by the implementation.
- Two other nodes, such as functions, distributions or the components of an [Array distribution](#sec:array-distribution){reference-type="ref" reference="sec:array-distribution"}, are identical if they have the same `type` and all of their components are identical, after all references have been resolved and all defaults have been applied.

Relative to a domain, an implementation [may]{.smallcaps} treat a parameter with a fixed axis (see [Domains](#sec:domains){reference-type="ref" reference="sec:domains"}) as the numeric literal of its `value`. The component `const` of a parameter point has no such effect.

Identity is an equivalence, not a tolerance: two numbers that are merely close to each other [must not]{.smallcaps} be treated as identical. Nodes of different `type` are never identical, also if they describe the same density or function.

Since names are unique (see [Global namespace](#sec:global-namespace){reference-type="ref" reference="sec:global-namespace"}), two references to the same name always refer to identical nodes, and every implementation [must]{.smallcaps} recognize this. An implementation [may]{.smallcaps} establish the identity of nodes with different names, with as much or as little effort as it chooses. Nodes whose identity it has not established [must]{.smallcaps} be treated as not identical. Where this standard requires nodes to be identical, an implementation that has not established their identity [must]{.smallcaps} reject the model. A model can therefore be accepted by one implementation and rejected by another, but two implementations that both accept it obtain the same result, up to the precision of their number representations. Authors [should]{.smallcaps} refer to a shared node by a single name wherever a model relies on its identity, since this is the only form that every implementation recognizes.

### Probability density functions (PDFs) {#sec:what-is-a-pdf}

Statistics literature often discriminates between probability density functions (PDF) for continuous probability distributions and probability mass functions (PMF) for discrete probability distributions. This standard use the term PDF for both continuous and discrete distributions. The concept of density is to be understood in terms of densities in the realm of measure theory here, that is the density of a probability measure (distribution) is its Radon-Nikodym derivative in respect to an (implied) reference measure.
In principle, any reference measure can be chosen that dominates all distributions of the model and does not depend on the model parameters. A different choice scales likelihood functions
(Sec. [Likelihood](#sec:likelihood-definition){reference-type="ref" reference="sec:likelihood-definition"}) by a constant factor that depends on choice of reference. In this standard, a specific reference measures is implied for each probability distribution, typically the Lebesgue measure for continuous distributions and the counting measure for discrete distributions. The standard aims to match the PDF (resp.&nbsp;PMF) most commonly used in literature for each specific probability distribution and the mathematical form of the PDF is documented explicitly for each distribution in the standard. So within HS${}^3$, probability densities and likelihood functions are unambiguous.
Here we use $\text{PDF}(m(\theta), x)$ to denote the density value of the probability distribution/measure $m$, parameterized by $\theta$, at the point/variate $x$, in respect to the implied reference for $m$.

### Observed and simulated data {#sec:data-generation}

The term data refers here to any collection of values that represents the outcome of an experiment. Data takes the same form as variates of distributions (see
[Distributions](#sec:distributions){reference-type="ref" reference="sec:distributions"}, i. e.&nbsp;a record of real values or vectors. To compare given data with a given model, the names and shapes of the data entries [must]{.smallcaps} match the variates of the probability distributions $m(\theta)$ that the model returns for a specific choice of parameters $\theta$.
This means that given a model $m$ and concrete parameter values $\theta$, drawing a set of random values from the probability distribution $m(\theta)$ produces a valid set of simulated observations. Implementations can use this to provide mock-data generation capabilities.

### Likelihood functions {#sec:likelihood-definition}

The concrete probability distribution $m(\theta)$ that a model $m$ returns for specific parameter values $\theta$ can be compared to observed data $x$. This gives rise to a likelihood $\mathcal{L}_{m,x}(\theta) = \text{PDF}(m(\theta), x)$ that is a real-valued function on the parameter space. Multiple distributions/models that describe different modes of observation can be combined with multiple sets of data that cover those modes of observation into a single likelihood (Sec.
[Likelihoods](#sec:likelihoods){reference-type="ref" reference="sec:likelihoods"}). In addition to using observed data, implementations [may]{.smallcaps} provide the option to use random data generated from
the model (see [Data](#sec:data-generation){reference-type="ref" reference="sec:data-generation"}) to check for Monte-Carlo closure.

### Frequentist parameter inference {#sec:frequentist-inference}

_This section is non-normative._

The standard method of frequentist inference is the maximum (or, respectively, profile) likelihood method. In the vast majority of cases, the test statistic used here is the likelihood ratio, that is, the ratio of two values of the likelihood corresponding to two different points in parameter space: one that maximizes the likelihood unconditionally, and one that maximizes the likelihood under some condition such as the values of the parameters of interest expected in the absence of a deviation from the null hypothesis. The corresponding building blocks for such an analysis, such as the list of parameters of interest and the likelihood function to be used, are specified in the analysis section of an HS${}^3$ configuration (Sec. [Analyses](#sec:analyses){reference-type="ref" reference="sec:analyses"}).

### Bayesian parameter inference {#sec:bayesian-inference}

_This section is non-normative._

The standard also encompasses the specification of Bayesian posterior distributions over parameters by combining (Sec.
[Analyses](#sec:analyses){reference-type="ref" reference="sec:analyses"}) likelihoods with probabilty distributions that acts the priors. Here concrete distributions are used to describe the prior probability of parameters in addition to parameterized distributions that are used to describe of the probability of observing specific data.

## How to read this document

In the context of this document, any `JSON` object is referred to as a struct. A key-value-pair inside such a struct is referred to as a component. If not explicitly stated otherwise, all components mentioned are mandatory.
The components located inside the top-level struct are referred to as top-level components.
The keywords [must]{.smallcaps}, [must not]{.smallcaps}, [required]{.smallcaps}, [shall]{.smallcaps}, [shall not]{.smallcaps}, [should]{.smallcaps}, [should not]{.smallcaps}, [recommended]{.smallcaps}, [may]{.smallcaps} and [optional]{.smallcaps} are used in accordance with IETF requirement levels [@rfc2119]. The keyword [need not]{.smallcaps} denotes the absence of a requirement.

## Terms and Types

This is a list of used types and terms in this document.

- `struct`: represented with { }, containing a _key:value_ mapping, keys are of type `string`.
- `component`: key-value pair within a struct
- `array`: ordered sequence of values without keys, represented with `[...]`. The permitted types of the elements are stated for each component; they can be `number`s, `string`s, `boolean`s, `struct`s, `array`s or `null`.
- `string`: references to objects, names and arbitrary information. Represented with `"..."`
- `number`: either floating or integer type values
- `boolean`: boolean values; they can be encoded as `true` and `false`
- `null`: the JSON value `null`. It is permitted only where a component explicitly allows it.

All `struct`s defining functions, distributions, parameters, variables, domains, likelihoods, data or parameter points will be referred to as `object`s. All `object`s [must]{.smallcaps} always have a component `name`. These names are subject to the uniqueness rule given in [Global namespace](#sec:global-namespace){reference-type="ref" reference="sec:global-namespace"}.

Within most top-level `component`s, any one `string` given as a value to any component [should]{.smallcaps} refer to the `name` of another `object`, unless explicitly stated otherwise. Top-level `component`s in which this is not the case are explicitly marked as such.

## File format

HS${}^3$ documents are encoded in the JSON format as defined in ISO/IEC 21778:2017 [@json]. Implementations [may]{.smallcaps} support other serialization formats that support a non-ambiguous mapping to JSON, such as TOML or YAML, in which case they [should]{.smallcaps} use a different file extension.

An HS${}^3$ document that contains a JSON object with two or more members of the same name is invalid. All numeric values [must]{.smallcaps} be finite IEEE-754 double-precision numbers that are representable as JSON numbers; the non-standard literals `NaN`, `Infinity` and `-Infinity` [must not]{.smallcaps} be used.

The [recommended]{.smallcaps} filename extension for HS${}^3$ JSON documents is `.hs3.json`.

## Validators

_This section is non-normative._

Future versions of this standard will recommend official validator implementations and schemata. Currently, these have not been finalized.

## How to get in touch

_This section is non-normative._

Visit the GitHub page <https://github.com/hep-statistics-serialization-standard/hep-statistics-serialization-standard>
