#ifndef ENIGMA_H
#define ENIGMA_H
#include <stddef.h>

#define ALPHABET_SIZE 26
#define MAX_PATH_LEN 512

typedef struct {
    int rotor[3];       /* left, middle, right; 0=I, 1=II, 2=III */
    int ring[3];        /* 0=A ... 25=Z */
    int position[3];    /* 0=A ... 25=Z */
} EnigmaSettings;

/* Pure backend APIs: return 1 on success and 0 for invalid arguments. */
int enigma_transform(const char *input, char *output, size_t output_size,
                     const EnigmaSettings *settings);
void caesar_transform(const char *input, char *output, int shift);
int vigenere_transform(const char *input, char *output, const char *key,
                       int direction);

void run_enigma_text(void);
void run_classical_cipher(void);
void run_file_cipher(void);
void show_about(void);
int read_line(const char *prompt, char *buffer, size_t size);
int read_int(const char *prompt, int min, int max, int *value);
void pause_enter(void);

#endif
