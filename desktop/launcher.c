// Still South · Linux launcher. No local server, sockets or shell commands.
#define _GNU_SOURCE
#include <errno.h>
#include <fcntl.h>
#include <limits.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#include <unistd.h>

extern const unsigned char game_begin[], game_end[];

static void fail(const char *reason) {
    perror(reason);
    exit(EXIT_FAILURE);
}

static void write_game(int fd, const char *temp) {
    size_t left = (uintptr_t)game_end - (uintptr_t)game_begin;
    const unsigned char *p = game_begin;
    while (left > 0) {
        ssize_t count = write(fd, p, left);
        if (count < 0 && errno == EINTR) continue;
        if (count <= 0) {
            int code = errno;
            if (temp) unlink(temp);
            errno = code;
            fail("Could not write the game");
        }
        p += count;
        left -= (size_t)count;
    }
}

static void join(char out[PATH_MAX], const char *dir, const char *file) {
    if (snprintf(out, PATH_MAX, "%s/%s", dir, file) >= PATH_MAX) {
        errno = ENAMETOOLONG;
        fail("Cache path");
    }
}

static void make_dir(const char *path) {
    if (mkdir(path, 0700) != 0 && errno != EEXIST) fail(path);
}

// One persistent path keeps browser-local settings and photographs available.
// Replace only a complete file, even if two launches race or writing fails.
static void unpack(char path[PATH_MAX]) {
    char base[PATH_MAX], dir[PATH_MAX], temp[PATH_MAX];
    const char *cache = getenv("XDG_CACHE_HOME");
    if (!cache || *cache != '/') {
        const char *home = getenv("HOME");
        if (!home || *home != '/') {
            fputs("Set XDG_CACHE_HOME to an absolute, writable directory.\n", stderr);
            exit(EXIT_FAILURE);
        }
        join(base, home, ".cache");
        cache = base;
    }
    make_dir(cache);
    join(dir, cache, "still-south");
    make_dir(dir);
    struct stat st;
    if (lstat(dir, &st) != 0) fail(dir);
    if (!S_ISDIR(st.st_mode) || st.st_uid != geteuid() || (st.st_mode & 0022)) {
        fprintf(stderr, "Expected a private cache directory at %s\n", dir);
        exit(EXIT_FAILURE);
    }
    join(path, dir, "index.html");
    join(temp, dir, ".new-XXXXXX");
    int fd = mkstemp(temp);
    if (fd == -1) fail(temp);
    write_game(fd, temp);
    if (close(fd) != 0 || rename(temp, path) != 0) {
        int code = errno;
        unlink(temp);
        errno = code;
        fail(path);
    }
}

static void app_url(char *dest, const char *path) {
    const char *prefix = "--app=file://";
    const char *hex = "0123456789ABCDEF";
    dest = stpcpy(dest, prefix);
    for (const unsigned char *p = (const unsigned char *)path; *p; ++p) {
        unsigned char c = *p;
        if ((c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') ||
            (c >= '0' && c <= '9') || strchr("/-._~", c)) {
            *dest++ = c;
        } else {
            *dest++ = '%';
            *dest++ = hex[c >> 4];
            *dest++ = hex[c & 15];
        }
    }
    *dest = 0;
}

int main(int argc, char **argv) {
    if (argc == 2 && !strcmp(argv[1], "--print-html")) {
        write_game(STDOUT_FILENO, NULL);
        return 0;
    }
    if (argc > 1 && (argc != 2 || strcmp(argv[1], "--default-browser"))) {
        fprintf(stderr, "Usage: %s [--default-browser | --print-html | --help]\n", argv[0]);
        return argc == 2 && !strcmp(argv[1], "--help") ? 0 : 2;
    }
    char file[PATH_MAX], url[PATH_MAX * 3 + 32];
    unpack(file);
    if (argc == 1) {
        app_url(url, file);
        const char *browsers[] = {"chromium", "google-chrome", "google-chrome-stable",
                                  "chromium-browser", "brave-browser", NULL};
        for (int i = 0; browsers[i]; i++)
            execlp(browsers[i], browsers[i], url, (char *)NULL);
    }
    execlp("xdg-open", "xdg-open", file, (char *)NULL);
    execlp("gio", "gio", "open", file, (char *)NULL);
    fprintf(stderr, "Open this file with a WebGL 2 browser: %s\n", file);
    return EXIT_FAILURE;
}
