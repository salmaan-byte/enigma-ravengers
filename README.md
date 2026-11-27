# ENIGMA – Interactive Rotor Cipher Machine

An interactive implementation of the historic Enigma rotor encryption machine, developed by **Team Ravengers** using C and JavaScript.

Explore how the Enigma machine transforms plaintext into ciphertext through rotating rotors, electrical substitution and reflector-based encryption.

**Live Demo:** https://ravengers.salmaanmohammad944.workers.dev/

---

## Overview

This project recreates the working principles of the Enigma encryption machine through an interactive web interface.

The project combines a C implementation of the encryption logic with a JavaScript implementation, allowing users to enter text, observe rotor movements and understand the encryption process step by step.

## Features

- **Interactive Rotor Machine:** Three configurable rotors – Rotor I, II and III.
- **Reflector B:** Implements the reflector mechanism.
- **Live Rotor Animation:** Watch rotor movements during encryption.
- **Step-by-Step Encryption:** Follow the transformation of individual characters.
- **Encryption and Decryption:** Encrypt and decrypt messages using the Enigma mechanism.
- **Backend Code Viewer:** Explore the underlying C implementation.
- **Interactive Interface:** A dark-themed interface with animated visual elements.
- **Alphabet Validation:** Supports uppercase English letters A–Z.

## Technical Architecture

| Component | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Original implementation | C |
| JavaScript implementation | JavaScript |
| Deployment | Cloudflare Workers |
| Configuration | Wrangler |

### Enigma Components

1. **Rotors:** Three rotors perform character substitution and rotate during encryption.
2. **Reflector:** Reflector B redirects the electrical signal through the rotor system.
3. **Stepping Mechanism:** Rotor positions change as characters are processed.
4. **Plugboard:** Refer to the implementation for the configured signal mapping.

## Verification

The implementation was tested using a known Enigma test vector:

| Input | Output |
|---|---|
| AAAAA | BDZGO |
| BDZGO | AAAAA |

The same configuration can encrypt and decrypt the message, demonstrating the reversible nature of the Enigma transformation.

## Project Structure

```text
enigma-ravengers/
│
├── assets/
├── backend-src/
│   ├── classical.c
│   ├── enigma.h
│   ├── main.c
│   ├── rotor.c
│   └── util.c
│
├── index.html
├── motion.js
├── lenis.min.js
├── worker.js
├── wrangler.jsonc
├── sitemap.xml
└── README.md
```

## Run Locally

**Requirements:**
- Node.js
- npm
- Wrangler CLI

Clone the repository:

```bash
git clone https://github.com/salmaan-byte/enigma-ravengers.git
```

Enter the project directory:

```bash
cd enigma-ravengers
```

Start the local Cloudflare development server:

```bash
npx wrangler dev
```

Open the local address displayed by Wrangler in your browser.

## Learning Outcomes

- Understanding classical encryption mechanisms.
- Implementing rotor-based substitution.
- Working with C and JavaScript.
- Translating backend logic between programming languages.
- Building interactive web interfaces.
- Deploying applications using Cloudflare Workers.

## Team Ravengers

Developed as a collaborative engineering project by **Team Ravengers**.

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.

---

**ENIGMA – Understanding encryption through interaction.**
