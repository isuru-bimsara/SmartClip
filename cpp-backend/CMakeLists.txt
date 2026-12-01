# cmake_minimum_required(VERSION 3.20)

# project(SmartClipBackend LANGUAGES CXX)

# set(CMAKE_CXX_STANDARD 17)
# set(CMAKE_CXX_STANDARD_REQUIRED ON)

# add_executable(
#     SmartClipBackend
#     src/main.cpp
# )

# target_include_directories(
#     SmartClipBackend
#     PRIVATE
#     include
# )

# target_compile_definitions(
#     SmartClipBackend
#     PRIVATE
#     UNICODE
#     _UNICODE
#     WIN32_LEAN_AND_MEAN
# )

# target_link_libraries(
#     SmartClipBackend
#     PRIVATE
#     User32
#     Shell32
#     Gdi32
# )

cmake_minimum_required(VERSION 3.20)

project(SmartClipBackend LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

add_executable(
    SmartClipBackend
    src/main.cpp
)

target_include_directories(
    SmartClipBackend
    PRIVATE
    include
)

target_compile_definitions(
    SmartClipBackend
    PRIVATE
    UNICODE
    _UNICODE
    WIN32_LEAN_AND_MEAN
)

target_link_libraries(
    SmartClipBackend
    PRIVATE
    User32
    Shell32
    Gdi32
)