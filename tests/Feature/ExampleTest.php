<?php

test('redirects the root url to login', function () {
    $this->get(route('home'))->assertRedirect(route('login'));
});
